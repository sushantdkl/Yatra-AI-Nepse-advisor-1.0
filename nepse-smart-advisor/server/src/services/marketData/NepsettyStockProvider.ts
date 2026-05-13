import { AxiosInstance } from 'axios';
import {
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
} from '../../types/marketData';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import {
  createHttpClient,
  createResponse,
  getErrorMessage,
  getFirstValue,
  getIsoDate,
  isMarketOpenNow,
  normalizeQuote,
  normalizeQuotes,
  toNumber,
} from './providerUtils';

export class NepsettyStockProvider implements MarketDataProvider {
  readonly name = 'nepsetty' as const;
  private readonly client: AxiosInstance;
  private readonly retryCount: number;

  constructor(private readonly baseUrl: string) {
    this.client = createHttpClient(baseUrl);
    this.retryCount = Math.max(1, Number(process.env.MARKET_PROVIDER_RETRY_COUNT || 2));
  }

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    return createResponse({
      data: {
        ok: true,
        provider: this.name,
        details: 'Nepsetty is an on-demand single-symbol verifier and is not polled for whole-market data',
      },
      source: 'fallback',
      provider: this.name,
      isLive: false,
      message: 'Nepsetty provider configured for on-demand stock lookup',
    });
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'Nepsetty supports single-symbol lookup only');
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.unavailable({ lastUpdated: new Date().toISOString() }, 'Nepsetty does not provide market summary');
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'Nepsetty does not provide top gainers');
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'Nepsetty does not provide top losers');
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    return this.unavailable([], 'Nepsetty does not provide company list');
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    return this.unavailable([], 'Nepsetty does not provide index data');
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const upperSymbol = symbol.toUpperCase();
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.retryCount; attempt += 1) {
      try {
        const response = await this.client.get('/api', { params: { symbol: upperSymbol } });
        const quote = this.normalizeResponse(response.data, upperSymbol);
        if (!quote) {
          return this.unavailable(null, `${upperSymbol} was not found in Nepsetty response`);
        }

        return createResponse({
          data: quote,
          source: 'live',
          provider: this.name,
          isLive: isMarketOpenNow(),
          message: `Verified ${upperSymbol} price using Nepsetty single-stock API`,
          lastUpdated: quote.lastUpdated,
        });
      } catch (error) {
        lastError = error;
      }
    }

    return this.unavailable(null, `Nepsetty lookup failed for ${upperSymbol}`, getErrorMessage(lastError));
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    return this.unavailable([], `Nepsetty does not provide history for ${symbol.toUpperCase()}`);
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private normalizeResponse(data: unknown, symbol: string): NormalizedMarketStock | null {
    const record = (data as any)?.data || (data as any)?.result || (data as any)?.stock || data;
    const quote = normalizeQuote(record as any) || normalizeQuotes(data)[0] || null;
    if (!quote) {
      const ltp = toNumber(getFirstValue(record as any, ['ltp', 'price', 'lastPrice', 'lastTradedPrice']));
      if (!ltp) return null;
      const previousClose = toNumber(getFirstValue(record as any, ['previousClose', 'prevClose', 'close']), ltp);
      const change = toNumber(getFirstValue(record as any, ['change', 'difference']), ltp - previousClose);
      const volume = toNumber(getFirstValue(record as any, ['volume', 'quantity', 'qty']));
      return {
        symbol,
        companyName: String(getFirstValue(record as any, ['companyName', 'name']) || symbol),
        sector: getFirstValue(record as any, ['sector', 'sectorName']) as string | undefined,
        ltp,
        open: toNumber(getFirstValue(record as any, ['open']), ltp),
        high: toNumber(getFirstValue(record as any, ['high']), ltp),
        low: toNumber(getFirstValue(record as any, ['low']), ltp),
        change,
        changePercent: toNumber(getFirstValue(record as any, ['changePercent', 'percentChange']), previousClose > 0 ? (change / previousClose) * 100 : 0),
        volume,
        previousClose,
        turnover: toNumber(getFirstValue(record as any, ['turnover']), ltp * volume),
        lastUpdated: getIsoDate(getFirstValue(record as any, ['lastUpdated', 'updatedAt', 'date'])),
        openPrice: toNumber(getFirstValue(record as any, ['open']), ltp),
        highPrice: toNumber(getFirstValue(record as any, ['high']), ltp),
        lowPrice: toNumber(getFirstValue(record as any, ['low']), ltp),
        lastUpdatedPrice: ltp,
        closingPrice: previousClose,
        totalVolume: volume,
        totalTradedValue: toNumber(getFirstValue(record as any, ['turnover']), ltp * volume),
      };
    }
    return {
      ...quote,
      symbol: quote.symbol || symbol,
      companyName: quote.companyName || symbol,
    };
  }

  private unavailable<T>(data: T, message: string, error?: string): MarketDataResponse<T> {
    return createResponse({
      data,
      source: 'unavailable',
      provider: this.name,
      isLive: false,
      success: false,
      message,
      error,
    });
  }
}
