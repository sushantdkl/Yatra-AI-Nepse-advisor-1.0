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
  getFirstValue,
  getIsoDate,
  isMarketOpenNow,
  normalizeArray,
  normalizeCompany,
  normalizeQuotes,
  toNumber,
} from './providerUtils';

export class YonepseProvider implements MarketDataProvider {
  readonly name = 'yonepse' as const;
  private readonly client: AxiosInstance;

  constructor(private readonly baseUrl: string) {
    this.client = createHttpClient(baseUrl);
  }

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    const data = await this.request('/market_status.json');
    return this.response({ ok: true, provider: this.name, details: data }, 'YONEPSE JSON is reachable');
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const data = await this.request('/nepse_data.json');
    return this.response(normalizeQuotes(data), 'Loaded market data from YONEPSE JSON fallback');
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    const data = await this.request<any>('/market_summary.json');
    return this.response(this.normalizeSummary(data), 'Loaded market summary from YONEPSE JSON fallback');
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const data = await this.request<any>('/top_stocks.json');
    return this.response(normalizeQuotes(data?.gainers || data?.topGainers || data), 'Loaded top gainers from YONEPSE JSON fallback');
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const data = await this.request<any>('/top_stocks.json');
    return this.response(normalizeQuotes(data?.losers || data?.topLosers || data), 'Loaded top losers from YONEPSE JSON fallback');
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    const data = await this.request('/all_securities.json');
    const companies = normalizeArray(data).map((item) => normalizeCompany(item)).filter(Boolean) as NormalizedCompany[];
    return this.response(companies, 'Loaded companies from YONEPSE JSON fallback');
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    const data = await this.request('/indices.json');
    const indices = normalizeArray(data).map((row) => ({
      name: String(getFirstValue(row, ['name', 'indexName', 'sector']) || 'NEPSE'),
      value: toNumber(getFirstValue(row, ['value', 'index', 'ltp'])),
      change: toNumber(getFirstValue(row, ['change', 'indexChange'])),
      changePercent: toNumber(getFirstValue(row, ['changePercent', 'percentChange', 'indexChangePercent'])),
      lastUpdated: getIsoDate(getFirstValue(row, ['lastUpdated', 'updatedAt', 'date'])),
    }));
    return this.response(indices, 'Loaded indices from YONEPSE JSON fallback');
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const live = await this.getLiveMarket();
    const quote = (live.data || []).find((item) => item.symbol === symbol.toUpperCase()) || null;
    return this.response(quote, quote ? `Loaded ${symbol.toUpperCase()} from YONEPSE` : `${symbol.toUpperCase()} not found in YONEPSE`);
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    return this.response([], `YONEPSE history is unavailable for ${symbol.toUpperCase()}`);
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    const data = await this.request<any>('/market_status.json');
    return this.response(this.normalizeSummary(data), 'Loaded market status from YONEPSE JSON fallback');
  }

  private async request<T>(path: string): Promise<T> {
    const response = await this.client.get<T>(path);
    return response.data;
  }

  private response<T>(data: T, message: string): MarketDataResponse<T> {
    return createResponse({
      data,
      source: 'fallback',
      provider: this.name,
      isLive: false,
      message,
      lastUpdated: new Date().toISOString(),
    });
  }

  private normalizeSummary(data: any): NormalizedMarketSummary {
    const record = data?.data || data || {};
    return {
      nepseIndex: toNumber(getFirstValue(record, ['nepseIndex', 'index', 'value'])),
      indexChange: toNumber(getFirstValue(record, ['indexChange', 'change'])),
      indexChangePercent: toNumber(getFirstValue(record, ['indexChangePercent', 'changePercent', 'percentChange'])),
      totalVolume: toNumber(getFirstValue(record, ['totalVolume', 'volume'])),
      totalTurnover: toNumber(getFirstValue(record, ['totalTurnover', 'turnover'])),
      totalTransactions: toNumber(getFirstValue(record, ['totalTransactions', 'transactions'])),
      advancers: toNumber(getFirstValue(record, ['advancers', 'gainers'])),
      decliners: toNumber(getFirstValue(record, ['decliners', 'losers'])),
      unchanged: toNumber(getFirstValue(record, ['unchanged'])),
      isMarketOpen: this.parseMarketOpen(getFirstValue(record, ['isMarketOpen', 'isOpen', 'open'])),
      lastUpdated: getIsoDate(getFirstValue(record, ['lastUpdated', 'updatedAt', 'date'])),
    };
  }

  private parseMarketOpen(value: unknown): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (['open', 'true', '1', 'yes'].includes(normalized)) return true;
      if (['closed', 'close', 'false', '0', 'no'].includes(normalized)) return false;
    }
    if (typeof value === 'number') return value === 1;
    return isMarketOpenNow();
  }
}
