export type Sector =
  | 'Banking'
  | 'Hydropower'
  | 'Insurance'
  | 'Finance'
  | 'Microfinance'
  | 'Manufacturing'
  | 'Hotels'
  | 'Trading'
  | 'Other';

export type Signal = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

// Core domain types requested

export interface Stock {
  symbol: string;
  name: string;
  sector: Sector | string;
  listedShares?: number;
  marketCap?: number;
  isActive: boolean;
  currentPrice?: number;
  priceChange?: number;
  percentChange?: number;
  volume?: number;
  // extra fields used by some components
  _id?: string;
  latestPrice?: StockPrice | null;
}

export interface StockPrice {
  symbol: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
  priceChange: number;
  percentChange: number;
}

export interface TechnicalIndicators {
  rsi: number;
  macd: number;
  macdSignal: number;
  macdHistogram: number;
  ma50: number;
  ma200: number;
  bollingerUpper: number;
  bollingerLower: number;
  volumeMA: number;
  technicalScore: number;
}

export interface FundamentalData {
  pe: number;
  eps: number;
  dividendYield: number;
  bookValue: number;
  sectorAvgPE: number;
  fundamentalScore: number;
}

export interface Recommendation {
  _id: string;
  symbol: string;
  sector: Sector | string;
  signal: Signal;
  confidenceScore: number;
  currentPrice: number;
  targetPrice: number;
  technicalScore: number;
  fundamentalScore: number;
  institutionalActivity: boolean;
  indicators: Partial<TechnicalIndicators>;
  fundamentals: Partial<FundamentalData>;
  reasoning: string;
  generatedAt: string;
}

export interface MarketOverview {
  nepseIndex: number;
  indexChange: number;
  indexChangePercent: number;
  totalVolume: number;
  totalTurnover: number;
  advancers: number;
  decliners: number;
  topGainers: Stock[];
  topLosers: Stock[];
  mostActive: Stock[];
  isMarketOpen: boolean;
}

export interface UserPreferences {
  riskTolerance: 'low' | 'medium' | 'high';
  preferredSectors: Sector[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  preferences?: UserPreferences;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
}

// Existing alert/search types used elsewhere

export interface AnomalyAlert {
  symbol: string;
  type: 'PRICE' | 'VOLUME' | 'DATA_QUALITY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
}

export interface InstitutionalAlert {
  symbol: string;
  date: string | Date;
  totalAmount: number;
  percent: number;
  message: string;
}

export interface MarketStatus {
  isOpen: boolean;
  nextOpenTime: string;
  indexValue: number;
}
