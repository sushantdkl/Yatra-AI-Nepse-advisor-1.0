export type DataSourceStatus = 'live' | 'cached' | 'fallback' | 'unavailable';
export type TradePriceSource = DataSourceStatus | 'practice';
export type MarketProviderName =
  | 'merolagani'
  | 'nepsetty'
  | 'nepsealpha'
  | 'chukul'
  | 'yonepse'
  | 'mongo_cache'
  | 'local'
  | 'none';

export interface SourceAwareResponse<T> {
  success: boolean;
  data?: T;
  source: DataSourceStatus;
  provider?: MarketProviderName | string;
  isLive?: boolean;
  error?: string;
  message?: string;
  meta?: Record<string, unknown>;
  timestamp: string;
  lastUpdated?: string;
  kathmanduTime?: string;
}

export interface NormalizedMarketStock {
  symbol: string;
  companyName: string;
  sector?: string;
  ltp: number;
  open: number;
  high: number;
  low: number;
  turnover: number;
  volume: number;
  lastUpdated: string;
  change: number;
  changePercent: number;
  difference?: number;
  previousClose?: number;
  // Legacy names kept for existing Yatra DTO helpers.
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  lastUpdatedPrice: number;
  closingPrice: number;
  totalVolume: number;
  totalTradedValue: number;
  provider?: MarketProviderName | string;
  source?: DataSourceStatus;
}

export interface NormalizedMarketSummary {
  nepseIndex?: number;
  indexChange?: number;
  indexChangePercent?: number;
  totalVolume?: number;
  totalTurnover?: number;
  totalTransactions?: number;
  advancers?: number;
  decliners?: number;
  unchanged?: number;
  volumeEstimated?: boolean;
  turnoverEstimated?: boolean;
  transactionsEstimated?: boolean;
  estimatedFields?: string[];
  summarySource?: string;
  indexSource?: string;
  isMarketOpen?: boolean;
  lastUpdated: string;
}

export interface NormalizedNepseIndex {
  name: string;
  value: number;
  change: number;
  changePercent: number;
  lastUpdated: string;
  provider?: MarketProviderName | string;
  source?: DataSourceStatus;
}

export interface NormalizedCompany {
  symbol: string;
  companyName: string;
  sector?: string;
  securityId?: string | number;
}

export interface NormalizedStockHistoryPoint {
  symbol: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
  change: number;
  changePercent: number;
}

export interface MarketPriceResult {
  symbol: string;
  price: number;
  source: TradePriceSource;
  provider?: MarketProviderName | string;
  isLive?: boolean;
  companyName?: string;
  timestamp: string;
  kathmanduTime: string;
}
