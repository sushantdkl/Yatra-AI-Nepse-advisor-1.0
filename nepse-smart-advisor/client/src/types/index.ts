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

export type Signal = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'WATCH' | 'SELL' | 'STRONG_SELL';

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
  riskScore?: number;
  technicalScore: number;
  fundamentalScore: number;
  institutionalActivity: boolean;
  indicators: Partial<TechnicalIndicators>;
  fundamentals: Partial<FundamentalData>;
  reasoning: string;
  generatedAt: string;
  insightTitle?: string;
  factors?: string[];
  disclaimer?: string;
}

export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  url?: string;
  publishedAt: string;
  category: string;
  relatedSymbols: string[];
}

export interface MarketOverview {
  nepseIndex?: number;
  indexChange?: number;
  indexChangePercent?: number;
  totalVolume: number;
  totalTurnover: number;
  totalTransactions?: number;
  advancers: number;
  decliners: number;
  unchanged?: number;
  topGainers: Stock[];
  topLosers: Stock[];
  mostActive: Stock[];
  isMarketOpen: boolean;
  indexSource?: MarketSourceStatus;
  indexProvider?: string;
  indexLastUpdated?: string;
  marketRowCount?: number;
  expectedMinimumRows?: number;
  summarySource?: string;
  estimatedFields?: string[];
  volumeEstimated?: boolean;
  turnoverEstimated?: boolean;
  transactionsEstimated?: boolean;
  source?: MarketSourceStatus;
  provider?: string;
  isLive?: boolean;
  timestamp?: string;
  lastUpdated?: string;
  kathmanduTime?: string;
  message?: string;
}

export type MarketSourceStatus = 'live' | 'cached' | 'fallback' | 'unavailable' | 'practice';

export interface PortfolioHolding {
  symbol: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  realizedProfitLoss: number;
  unrealizedProfitLoss: number;
  unrealizedProfitLossPercent: number;
  priceSource: MarketSourceStatus;
  kathmanduTime?: string;
}

export interface PortfolioSummary {
  userId: string;
  displayName: string;
  balance: number;
  startingBalance: number;
  holdings: PortfolioHolding[];
  holdingsValue: number;
  totalValue: number;
  realizedProfitLoss: number;
  unrealizedProfitLoss: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
  tradeCount: number;
  updatedAt?: string;
  equityCurve?: Array<{
    date: string;
    cashBalance: number;
    realizedProfitLoss: number;
    tradeValue: number;
    symbol: string;
    side: 'BUY' | 'SELL';
  }>;
}

export interface Trade {
  _id: string;
  userId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  grossAmount: number;
  realizedProfitLoss: number;
  priceSource: MarketSourceStatus;
  kathmanduTime: string;
  createdAt: string;
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  displayName: string;
  totalValue: number;
  balance: number;
  holdingsValue: number;
  realizedProfitLoss: number;
  unrealizedProfitLoss: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
  tradeCount: number;
}

export interface Competition {
  _id: string;
  name: string;
  description?: string;
  status: 'draft' | 'active' | 'completed';
  startingBalance: number;
  startsAt: string;
  endsAt?: string;
  participants: Array<{
    userId: string;
    displayName: string;
    joinedAt: string;
  }>;
  participantCount?: number;
  leaderboardPreview?: LeaderboardRow[];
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
