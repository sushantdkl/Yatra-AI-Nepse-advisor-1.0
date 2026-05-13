import {
  MarketProviderName,
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
  SourceAwareResponse,
} from '../../types/marketData';

export type MarketDataResponse<T> = SourceAwareResponse<T>;

export interface MarketProviderHealth {
  ok: boolean;
  provider: MarketProviderName;
  details?: unknown;
}

export interface MarketDataProvider {
  readonly name: MarketProviderName;

  getHealth(): Promise<MarketDataResponse<MarketProviderHealth>>;
  getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>>;
  getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>>;
  getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>>;
  getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>>;
  getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>>;
  getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>>;
  getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>>;
  getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>>;
  getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>>;
}

