import { MarketSnapshot } from '../../models/MarketSnapshot';
import {
  DataSourceStatus,
  MarketPriceResult,
  MarketProviderName,
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
  SourceAwareResponse,
} from '../../types/marketData';
import { ChukulProvider } from './ChukulProvider';
import { LocalFallbackProvider } from './LocalFallbackProvider';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import { MeroLaganiLiveProvider } from './MeroLaganiLiveProvider';
import { MongoCachedMarketProvider } from './MongoCachedMarketProvider';
import { NepseAlphaProvider } from './NepseAlphaProvider';
import { NepsettyStockProvider } from './NepsettyStockProvider';
import { YonepseProvider } from './YonepseProvider';
import { createResponse, getKathmanduTimestamp, isMarketOpenNow } from './providerUtils';

type ProviderMethod<T> = (provider: MarketDataProvider) => Promise<MarketDataResponse<T>>;

type SnapshotKey =
  | 'nepse_health'
  | 'nepse_live_market'
  | 'nepse_summary'
  | 'nepse_top_gainers'
  | 'nepse_top_losers'
  | 'nepse_top_turnovers'
  | 'nepse_company_list'
  | 'nepse_index'
  | 'nepse_status'
  | `stock:${string}`
  | `history:${string}`;

interface MemoryCacheEntry<T> {
  expiresAt: number;
  response: MarketDataResponse<T>;
}

interface ProviderStatus {
  ok: boolean;
  provider: MarketProviderName;
  source: DataSourceStatus;
  isLive: boolean;
  message: string;
  lastUpdated?: string;
  error?: string;
  meta?: Record<string, unknown>;
}

export class MarketDataService {
  private static instance: MarketDataService | null = null;

  private readonly liveProvider: MeroLaganiLiveProvider;
  private readonly nepsettyProvider: NepsettyStockProvider;
  private readonly yonepseProvider: YonepseProvider;
  private readonly cachedProvider: MongoCachedMarketProvider;
  private readonly localProvider: LocalFallbackProvider;
  private readonly enrichmentProviders: MarketDataProvider[];
  private readonly memoryCache = new Map<string, MemoryCacheEntry<unknown>>();
  private readonly pendingRequests = new Map<string, Promise<MarketDataResponse<unknown>>>();
  private readonly providerStatuses = new Map<MarketProviderName, ProviderStatus>();
  private lastStatus: ProviderStatus = {
    ok: false,
    provider: 'none',
    source: 'unavailable',
    isLive: false,
    message: 'Market data has not been requested yet',
  };

  static getInstance(): MarketDataService {
    if (!MarketDataService.instance) {
      MarketDataService.instance = new MarketDataService();
    }
    return MarketDataService.instance;
  }

  private constructor() {
    const meroLaganiUrl = process.env.MEROLAGANI_LIVE_URL || 'https://merolagani.com/latestmarket.aspx';
    const nepsettyUrl = process.env.NEPSETTY_API_BASE_URL || 'https://nepsetty.kokomo.workers.dev';
    const yonepseUrl = process.env.YONEPSE_BASE_URL || 'https://shubhamnpk.github.io/yonepse/data';

    this.liveProvider = new MeroLaganiLiveProvider(meroLaganiUrl);
    this.nepsettyProvider = new NepsettyStockProvider(nepsettyUrl);
    this.yonepseProvider = new YonepseProvider(yonepseUrl);
    this.cachedProvider = new MongoCachedMarketProvider();
    this.localProvider = new LocalFallbackProvider();
    this.enrichmentProviders = [new NepseAlphaProvider(), new ChukulProvider()];
  }

  getKathmanduTimestamp(date = new Date()): string {
    return getKathmanduTimestamp(date);
  }

  getProviderPriority(): string[] {
    return [
      'merolagani',
      'nepsetty(on-demand)',
      'nepsealpha(enrichment)',
      'chukul(enrichment)',
      'yonepse',
      'mongo_cache',
      'local',
    ];
  }

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    const health = await this.liveProvider.getHealth();
    this.remember(health);
    return health;
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.resolveMarket('nepse_live_market', (provider) => provider.getLiveMarket(), {
      saveSnapshot: true,
      saveHistory: true,
    });
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.resolveMarket('nepse_summary', (provider) => provider.getMarketSummary(), {
      saveSnapshot: true,
    });
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.resolveMarket('nepse_top_gainers', (provider) => provider.getTopGainers(), {
      saveSnapshot: true,
    });
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.resolveMarket('nepse_top_losers', (provider) => provider.getTopLosers(), {
      saveSnapshot: true,
    });
  }

  async getTopTurnovers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.resolveMarket('nepse_top_turnovers', async (provider) => {
      const withTurnovers = provider as MarketDataProvider & {
        getTopTurnovers?: () => Promise<MarketDataResponse<NormalizedMarketStock[]>>;
      };
      if (withTurnovers.getTopTurnovers) return withTurnovers.getTopTurnovers();

      const market = await provider.getLiveMarket();
      return {
        ...market,
        data: [...(market.data || [])]
          .sort((a, b) => (b.turnover || b.ltp * b.volume) - (a.turnover || a.ltp * a.volume))
          .slice(0, 10),
        message: `Built top turnovers from ${provider.name} live market rows`,
      };
    });
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    return this.resolveMarket('nepse_company_list', (provider) => provider.getCompanies(), {
      saveSnapshot: true,
    });
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    return this.resolveMarket('nepse_index', (provider) => provider.getNepseIndex(), {
      saveSnapshot: true,
    });
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const upperSymbol = symbol.toUpperCase();
    const cacheKey = `stock:${upperSymbol}`;
    const memory = this.getMemory<NormalizedMarketStock | null>(cacheKey);
    if (memory) return memory;

    const marketQuote = await this.getBestKnownMarketQuote(upperSymbol);
    const verified = await this.getNepsettyQuote(upperSymbol);

    if (this.hasUsableData(verified) && verified.data) {
      const merged = this.mergeQuotes(marketQuote?.data || null, verified.data);
      const response = createResponse({
        data: merged,
        source: 'live',
        provider: 'nepsetty',
        isLive: Boolean(verified.isLive && isMarketOpenNow()),
        message: `Loaded ${upperSymbol} with Nepsetty price verification`,
        lastUpdated: verified.lastUpdated || merged.lastUpdated,
      });
      await this.saveSnapshot(cacheKey, response);
      this.setMemory(cacheKey, response);
      this.remember(response);
      return response;
    }

    if (marketQuote?.data) {
      const response = createResponse({
        data: marketQuote.data,
        source: marketQuote.source,
        provider: (marketQuote.provider as MarketProviderName) || 'mongo_cache',
        isLive: Boolean(marketQuote.isLive),
        message: `${upperSymbol} loaded from latest known whole-market data`,
        lastUpdated: marketQuote.lastUpdated,
      });
      this.setMemory(cacheKey, response);
      this.remember(response);
      return response;
    }

    const unavailable = createResponse<NormalizedMarketStock | null>({
      data: null,
      source: 'unavailable',
      provider: 'none',
      isLive: false,
      success: false,
      message: `${upperSymbol} is unavailable from all market providers`,
    });
    this.remember(unavailable);
    return unavailable;
  }

  async getVerifiedMarketPrice(symbol: string): Promise<MarketPriceResult> {
    const upperSymbol = symbol.toUpperCase();
    const verified = await this.getNepsettyQuote(upperSymbol);

    if (this.hasUsableData(verified) && verified.data?.ltp) {
      return {
        symbol: upperSymbol,
        price: verified.data.ltp,
        source: verified.source,
        provider: verified.provider,
        isLive: verified.isLive,
        companyName: verified.data.companyName,
        timestamp: verified.timestamp,
        kathmanduTime: verified.kathmanduTime || getKathmanduTimestamp(),
      };
    }

    const marketQuote = await this.getBestKnownMarketQuote(upperSymbol);
    if (marketQuote?.data?.ltp) {
      return {
        symbol: upperSymbol,
        price: marketQuote.data.ltp,
        source: marketQuote.provider === 'local' ? 'practice' : marketQuote.source,
        provider: marketQuote.provider,
        isLive: marketQuote.isLive,
        companyName: marketQuote.data.companyName,
        timestamp: marketQuote.timestamp,
        kathmanduTime: marketQuote.kathmanduTime || getKathmanduTimestamp(),
      };
    }

    throw new Error(`No market price available for ${upperSymbol}`);
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    const upperSymbol = symbol.toUpperCase();
    const cached = await this.cachedProvider.getStockHistory(upperSymbol);
    if (cached.data?.length) {
      this.remember(cached);
      return cached;
    }

    if ((process.env.ENABLE_SCRAPER_PROVIDERS || 'true') !== 'false') {
      for (const provider of this.enrichmentProviders) {
        try {
          const response = await provider.getStockHistory(upperSymbol);
          this.updateProviderStatus(provider.name, response);
          if (response.data?.length) {
            return response;
          }
        } catch (error: any) {
          this.updateProviderStatus(provider.name, this.unavailableResponse([], provider.name, error?.message));
        }
      }
    }

    return createResponse({
      data: [],
      source: 'unavailable',
      provider: 'mongo_cache',
      isLive: false,
      success: true,
      message: `${upperSymbol} chart history is not available yet`,
    });
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
  }

  getStatusResponse(): MarketDataResponse<unknown> {
    const providerStatus = (provider: MarketProviderName, fallbackMessage: string): ProviderStatus =>
      this.providerStatuses.get(provider) || {
        ok: provider === 'local',
        provider,
        source: provider === 'local' ? 'fallback' : 'unavailable',
        isLive: false,
        message: fallbackMessage,
      };

    return createResponse({
      data: {
        lastStatus: this.lastStatus,
        isHealthy: this.lastStatus.source !== 'unavailable',
        providers: {
          merolagani: providerStatus('merolagani', 'MeroLagani live provider has not been checked yet'),
          nepsetty: providerStatus('nepsetty', 'Nepsetty is configured for on-demand selected-stock verification'),
          yonepse: providerStatus('yonepse', 'YONEPSE fallback has not been checked yet'),
          mongo_cache: providerStatus('mongo_cache', 'MongoDB cache has not been checked yet'),
          local_fallback: providerStatus('local', 'Local fallback is available for demo/development only'),
        },
        providerPriority: this.getProviderPriority(),
        sourceUrls: {
          merolagani: this.liveProvider.getSourceUrl(),
          nepsetty: this.nepsettyProvider.getBaseUrl(),
          yonepse: process.env.YONEPSE_BASE_URL || 'https://shubhamnpk.github.io/yonepse/data',
        },
        cacheTtlSeconds: this.getCacheTtlSeconds(),
        pollIntervalSeconds: Number(process.env.MARKET_POLL_INTERVAL_SECONDS || process.env.NEPSE_POLL_INTERVAL_SECONDS || 30),
        timezone: process.env.MARKET_TIMEZONE || 'Asia/Kathmandu',
        isMarketOpen: isMarketOpenNow(),
        rowCount: this.lastStatus.meta?.rowCount,
        expectedMinimumRows: this.lastStatus.meta?.expectedMinimumRows || 200,
        summarySource: this.lastStatus.meta?.summarySource,
        indexSource: this.lastStatus.meta?.indexSource,
      },
      source: this.lastStatus.source,
      provider: this.lastStatus.provider,
      isLive: this.lastStatus.isLive,
      message: this.lastStatus.message,
      lastUpdated: this.lastStatus.lastUpdated,
    });
  }

  async clearCache(): Promise<void> {
    this.memoryCache.clear();
    await MarketSnapshot.deleteMany({});
  }

  private async resolveMarket<T>(
    cacheKey: SnapshotKey,
    method: ProviderMethod<T>,
    options: { saveSnapshot?: boolean; saveHistory?: boolean } = {}
  ): Promise<MarketDataResponse<T>> {
    const memory = this.getMemory<T>(cacheKey);
    if (memory) return memory;

    const pending = this.pendingRequests.get(cacheKey);
    if (pending) return pending as Promise<MarketDataResponse<T>>;

    const request = this.resolveMarketUncached(cacheKey, method, options);
    this.pendingRequests.set(cacheKey, request as Promise<MarketDataResponse<unknown>>);
    try {
      return await request;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }

  private async resolveMarketUncached<T>(
    cacheKey: SnapshotKey,
    method: ProviderMethod<T>,
    options: { saveSnapshot?: boolean; saveHistory?: boolean } = {}
  ): Promise<MarketDataResponse<T>> {
    const errors: string[] = [];
    const networkProviders: MarketDataProvider[] = [this.liveProvider];
    if ((process.env.ENABLE_MARKET_FALLBACK || 'true') !== 'false') {
      networkProviders.push(this.yonepseProvider);
    }

    for (const provider of networkProviders) {
      try {
        const response = this.coerceSource(await method(provider));
        this.updateProviderStatus(provider.name, response);
        if (this.hasUsableData(response)) {
          if (options.saveSnapshot) await this.saveSnapshot(cacheKey, response, options.saveHistory);
          this.setMemory(cacheKey, response);
          this.remember(response);
          return response;
        }
        errors.push(`${provider.name}: ${response.message || 'No usable data'}`);
      } catch (error: any) {
        errors.push(`${provider.name}: ${error?.message || 'Provider failed'}`);
        this.updateProviderStatus(provider.name, this.unavailableResponse(undefined, provider.name, error?.message));
      }
    }

    const cached = await method(this.cachedProvider).catch((error: any) => {
      errors.push(`mongo_cache: ${error?.message || 'Cache failed'}`);
      return null;
    });
    if (cached) {
      this.updateProviderStatus(this.cachedProvider.name, cached);
      if (this.hasUsableData(cached)) {
        const withError = { ...cached, error: errors.join(' | ') || cached.error };
        this.setMemory(cacheKey, withError);
        this.remember(withError);
        return withError;
      }
    }

    const local = await method(this.localProvider).catch((error: any) => {
      errors.push(`local: ${error?.message || 'Local fallback failed'}`);
      return null;
    });
    if (local) {
      const safeLocal = { ...local, source: 'fallback' as DataSourceStatus, isLive: false, error: errors.join(' | ') || local.error };
      this.updateProviderStatus(this.localProvider.name, safeLocal);
      if (this.hasUsableData(safeLocal)) {
        this.setMemory(cacheKey, safeLocal);
        this.remember(safeLocal);
        return safeLocal;
      }
    }

    const unavailable = createResponse<T>({
      source: 'unavailable',
      provider: 'none',
      isLive: false,
      success: false,
      message: 'Market data is unavailable',
      error: errors.join(' | ') || 'No market data provider returned usable data',
    });
    this.remember(unavailable);
    return unavailable;
  }

  private async getBestKnownMarketQuote(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null> | null> {
    const memoryMarket = this.getMemory<NormalizedMarketStock[]>('nepse_live_market');
    const memoryQuote = (memoryMarket?.data || []).find((row) => row.symbol === symbol);
    if (memoryQuote && memoryMarket) {
      return createResponse({
        data: memoryQuote,
        source: memoryMarket.source,
        provider: (memoryMarket.provider as MarketProviderName) || 'mongo_cache',
        isLive: Boolean(memoryMarket.isLive),
        message: `${symbol} loaded from in-memory market cache`,
        lastUpdated: memoryMarket.lastUpdated,
      });
    }

    const mongoQuote = await this.cachedProvider.getStockBySymbol(symbol);
    if (this.hasUsableData(mongoQuote)) return mongoQuote;

    const market = await this.getLiveMarket();
    const quote = (market.data || []).find((row) => row.symbol === symbol) || null;
    if (!quote) return null;

    return createResponse({
      data: quote,
      source: market.source,
      provider: (market.provider as MarketProviderName) || 'none',
      isLive: Boolean(market.isLive),
      message: `${symbol} loaded from latest whole-market provider`,
      lastUpdated: market.lastUpdated,
    });
  }

  private async getNepsettyQuote(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const cacheKey = `nepsetty:${symbol}`;
    const memory = this.getMemory<NormalizedMarketStock | null>(cacheKey);
    if (memory) return memory;

    const response = this.coerceSource(await this.nepsettyProvider.getStockBySymbol(symbol));
    this.updateProviderStatus(this.nepsettyProvider.name, response);
    if (this.hasUsableData(response)) {
      this.setMemory(cacheKey, response);
    }
    return response;
  }

  private mergeQuotes(base: NormalizedMarketStock | null, verified: NormalizedMarketStock): NormalizedMarketStock {
    return {
      ...verified,
      companyName: verified.companyName || base?.companyName || verified.symbol,
      sector: verified.sector || base?.sector,
      open: verified.open || base?.open || verified.ltp,
      high: verified.high || base?.high || verified.ltp,
      low: verified.low || base?.low || verified.ltp,
      volume: verified.volume || base?.volume || 0,
      turnover: verified.turnover || base?.turnover || verified.ltp * (verified.volume || base?.volume || 0),
      previousClose: verified.previousClose || base?.previousClose,
      lastUpdated: verified.lastUpdated || base?.lastUpdated || new Date().toISOString(),
      openPrice: verified.open || base?.open || verified.ltp,
      highPrice: verified.high || base?.high || verified.ltp,
      lowPrice: verified.low || base?.low || verified.ltp,
      lastUpdatedPrice: verified.ltp,
      closingPrice: verified.previousClose || base?.previousClose || verified.ltp,
      totalVolume: verified.volume || base?.volume || 0,
      totalTradedValue: verified.turnover || base?.turnover || verified.ltp * (verified.volume || base?.volume || 0),
    };
  }

  private hasUsableData<T>(response: SourceAwareResponse<T>): boolean {
    if (!response.success || response.source === 'unavailable') return false;
    if (Array.isArray(response.data)) return response.data.length > 0;
    return response.data !== undefined && response.data !== null;
  }

  private coerceSource<T>(response: MarketDataResponse<T>): MarketDataResponse<T> {
    if (response.provider === 'merolagani' || response.provider === 'nepsetty') {
      return { ...response, source: 'live', isLive: Boolean(response.isLive && isMarketOpenNow()) };
    }

    if (response.provider === 'mongo_cache') {
      return { ...response, source: 'cached', isLive: false };
    }

    if (response.provider === 'local') {
      return { ...response, source: 'fallback', isLive: false };
    }

    return { ...response, source: response.source === 'live' ? 'fallback' : response.source, isLive: false };
  }

  private getMemory<T>(key: string): MarketDataResponse<T> | null {
    const memory = this.memoryCache.get(key);
    if (memory && memory.expiresAt > Date.now()) return memory.response as MarketDataResponse<T>;
    if (memory) this.memoryCache.delete(key);
    return null;
  }

  private setMemory<T>(key: string, response: MarketDataResponse<T>) {
    this.memoryCache.set(key, {
      expiresAt: Date.now() + this.getCacheTtlSeconds() * 1000,
      response,
    });
  }

  private getCacheTtlSeconds(): number {
    const configured = Number(process.env.MARKET_CACHE_TTL_SECONDS || process.env.NEPSE_CACHE_TTL_SECONDS || 30);
    return Number.isFinite(configured) && configured > 0 ? configured : 30;
  }

  private async saveSnapshot<T>(key: string, response: MarketDataResponse<T>, saveHistory = false): Promise<void> {
    if (!response.data || response.source === 'unavailable' || response.provider === 'local' || response.provider === 'mongo_cache') return;

    try {
      const fetchedAt = new Date(response.lastUpdated || response.timestamp);
      await MarketSnapshot.findOneAndUpdate(
        { key },
        {
          key,
          data: response.data,
          provider: String(response.provider || 'unknown'),
          fetchedAt,
          lastError: undefined,
        },
        { upsert: true, new: true }
      );

      if (saveHistory && key === 'nepse_live_market' && Array.isArray(response.data) && response.data.length) {
        await MarketSnapshot.create({
          key: `market_history:${Date.now()}`,
          data: response.data,
          provider: String(response.provider || 'unknown'),
          fetchedAt,
        });
      }
    } catch (error) {
      console.warn(`Failed to save market snapshot for ${key}:`, error);
    }
  }

  private remember<T>(response: MarketDataResponse<T>) {
    this.lastStatus = {
      ok: response.success,
      provider: (response.provider as MarketProviderName) || 'none',
      source: response.source,
      isLive: Boolean(response.isLive),
      message: response.message || 'Market data response received',
      lastUpdated: response.lastUpdated || response.timestamp,
      error: response.error,
      meta: response.meta,
    };
    this.updateProviderStatus(this.lastStatus.provider, response);
  }

  private updateProviderStatus<T>(provider: MarketProviderName | string | undefined, response: MarketDataResponse<T>) {
    if (!provider || provider === 'none') return;
    this.providerStatuses.set(provider as MarketProviderName, {
      ok: response.success && response.source !== 'unavailable',
      provider: provider as MarketProviderName,
      source: response.source,
      isLive: Boolean(response.isLive),
      message: response.message || 'Provider response received',
      lastUpdated: response.lastUpdated || response.timestamp,
      error: response.error,
      meta: response.meta,
    });
  }

  private unavailableResponse<T>(data: T, provider: MarketProviderName | string, message?: string): MarketDataResponse<T> {
    return createResponse({
      data,
      source: 'unavailable',
      provider: provider as MarketProviderName,
      isLive: false,
      success: false,
      message: message || `${provider} provider unavailable`,
      error: message,
    });
  }
}

export const marketDataService = MarketDataService.getInstance();
