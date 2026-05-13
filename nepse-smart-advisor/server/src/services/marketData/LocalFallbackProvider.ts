import {
  mockCompanyList,
  mockLiveMarket,
  mockNepseIndex,
  mockNepseSummary,
  mockPriceVolume,
  mockTopGainers,
  mockTopLosers,
} from '../../data/mockNepseData';
import {
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
} from '../../types/marketData';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import {
  createResponse,
  getFirstValue,
  getIsoDate,
  isMarketOpenNow,
  normalizeArray,
  normalizeCompany,
  normalizeQuotes,
  toNumber,
} from './providerUtils';

export class LocalFallbackProvider implements MarketDataProvider {
  readonly name = 'local' as const;

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    return this.response({ ok: true, provider: this.name }, 'Using local development market data fallback');
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const rows = normalizeQuotes(mockLiveMarket);
    return this.response(rows, 'Using local development market data fallback');
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.response(this.normalizeSummary(mockNepseSummary), 'Using local development market summary fallback');
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.response(normalizeQuotes(mockTopGainers), 'Using local development top gainers fallback');
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.response(normalizeQuotes(mockTopLosers), 'Using local development top losers fallback');
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    const companies = normalizeArray(mockCompanyList).map((item) => normalizeCompany(item)).filter(Boolean) as NormalizedCompany[];
    return this.response(companies, 'Using local development companies fallback');
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    const rows = normalizeArray(mockNepseIndex);
    const indices = rows.length
      ? rows.map((row) => ({
          name: String(getFirstValue(row, ['name', 'indexName']) || 'NEPSE'),
          value: toNumber(getFirstValue(row, ['value', 'index', 'ltp', 'nepseIndex'])),
          change: toNumber(getFirstValue(row, ['change', 'indexChange'])),
          changePercent: toNumber(getFirstValue(row, ['changePercent', 'percentChange', 'indexChangePercent'])),
          lastUpdated: getIsoDate(getFirstValue(row, ['lastUpdated', 'updatedAt', 'date'])),
        }))
      : [
          {
            name: 'NEPSE',
            value: toNumber((mockNepseSummary as any).nepseIndex),
            change: toNumber((mockNepseSummary as any).indexChange),
            changePercent: toNumber((mockNepseSummary as any).indexChangePercent),
            lastUpdated: new Date().toISOString(),
          },
        ];

    return this.response(indices, 'Using local development index fallback');
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const rows = normalizeQuotes(mockLiveMarket);
    const quote = rows.find((item) => item.symbol === symbol.toUpperCase()) || null;
    return this.response(quote, quote ? `Using local development fallback for ${symbol.toUpperCase()}` : `${symbol.toUpperCase()} is unavailable in local fallback`);
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    const quote = normalizeQuotes(mockPriceVolume).find((item) => item.symbol === symbol.toUpperCase());
    const history = quote
      ? [
          {
            symbol: quote.symbol,
            date: quote.lastUpdated,
            open: quote.open,
            high: quote.high,
            low: quote.low,
            close: quote.ltp,
            volume: quote.volume,
            turnover: quote.turnover,
            change: quote.change,
            changePercent: quote.changePercent,
          },
        ]
      : [];

    return this.response(history, `Using local development history fallback for ${symbol.toUpperCase()}`);
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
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
    return {
      nepseIndex: toNumber(data?.nepseIndex),
      indexChange: toNumber(data?.indexChange),
      indexChangePercent: toNumber(data?.indexChangePercent),
      totalVolume: toNumber(data?.totalVolume),
      totalTurnover: toNumber(data?.totalTurnover),
      totalTransactions: toNumber(data?.totalTransactions),
      advancers: toNumber(data?.advancers),
      decliners: toNumber(data?.decliners),
      unchanged: toNumber(data?.unchanged),
      isMarketOpen: isMarketOpenNow(),
      lastUpdated: new Date().toISOString(),
    };
  }
}
