// Request DTOs
export interface CreateStockRequest {
  symbol: string;
  name: string;
  sector: string;
  marketCap?: number;
}

export interface UpdateStockRequest {
  name?: string;
  sector?: string;
  marketCap?: number;
}

// Response DTOs
export interface StockResponse {
  _id: string;
  symbol: string;
  name: string;
  sector: string;
  marketCap?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockPriceResponse {
  _id: string;
  symbol: string;
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalResponse {
  symbol: string;
  sma20: number;
  sma50: number;
  sma200: number;
  rsi: number;
  macd: number;
  signal: number;
  histogram: number;
  timestamp: Date;
}

export interface FundamentalResponse {
  symbol: string;
  pe: number;
  pb: number;
  roe: number;
  currentRatio: number;
  debtToEquity: number;
  timestamp: Date;
}

export interface MarketOverviewResponse {
  totalStocks: number;
  gainers: StockResponse[];
  losers: StockResponse[];
  timestamp: Date;
}
