import { Stock } from '../models/Stock';
import { StockPrice } from '../models/StockPrice';
import {
  DataSourceStatus,
  MarketPriceResult,
  NormalizedMarketStock,
} from '../types/marketData';
import { marketDataService } from './marketData/MarketDataService';
import { isMarketOpenNow } from './marketData/providerUtils';

export const normalizeMarketStocks = (data: unknown): NormalizedMarketStock[] => {
  if (Array.isArray(data)) return data as NormalizedMarketStock[];
  const record = data as any;
  if (Array.isArray(record?.data)) return record.data as NormalizedMarketStock[];
  return [];
};

export const getReliableMarketRows = async (): Promise<{
  rows: NormalizedMarketStock[];
  source: DataSourceStatus;
  provider?: string;
  isLive?: boolean;
  timestamp: string;
  lastUpdated?: string;
  kathmanduTime: string;
  message?: string;
}> => {
  const result = await marketDataService.getLiveMarket();
  return {
    rows: result.data || [],
    source: result.source,
    provider: result.provider,
    isLive: result.isLive,
    timestamp: result.timestamp,
    lastUpdated: result.lastUpdated,
    kathmanduTime: result.kathmanduTime || marketDataService.getKathmanduTimestamp(),
    message: result.message,
  };
};

export const rowToStockDto = (row: NormalizedMarketStock, stock?: any) => ({
  _id: stock?._id?.toString(),
  symbol: row.symbol,
  name: stock?.name || row.companyName || row.symbol,
  sector: stock?.sector || row.sector || 'Other',
  listedShares: stock?.listedShares,
  marketCap: stock?.marketCap,
  isActive: stock?.isActive ?? true,
  currentPrice: row.ltp,
  priceChange: row.change,
  percentChange: row.changePercent,
  volume: row.volume,
  latestPrice: {
    symbol: row.symbol,
    date: row.lastUpdated || new Date().toISOString(),
    open: row.open,
    high: row.high,
    low: row.low,
    close: row.ltp,
    volume: row.volume,
    turnover: row.turnover,
    priceChange: row.change,
    percentChange: row.changePercent,
  },
});

export const getReliableStockList = async (filter: {
  sector?: string;
  search?: string;
  sortBy?: string;
} = {}) => {
  const [market, stocks] = await Promise.all([
    getReliableMarketRows(),
    Stock.find({ isActive: true }).lean(),
  ]);

  const stockMap = new Map(stocks.map((stock: any) => [stock.symbol, stock]));
  const marketMap = new Map(market.rows.map((row) => [row.symbol, row]));
  const symbols = new Set<string>([
    ...stocks.map((stock: any) => stock.symbol),
    ...market.rows.map((row) => row.symbol),
  ]);

  let rows = [...symbols].map((symbol) => {
    const stock = stockMap.get(symbol);
    const marketRow = marketMap.get(symbol);
    if (marketRow) return rowToStockDto(marketRow, stock);

    return {
      _id: stock?._id?.toString(),
      symbol,
      name: stock?.name || symbol,
      sector: stock?.sector || 'Other',
      listedShares: stock?.listedShares,
      marketCap: stock?.marketCap,
      isActive: stock?.isActive ?? true,
      currentPrice: 0,
      priceChange: 0,
      percentChange: 0,
      volume: 0,
      latestPrice: null,
    };
  });

  if (filter.sector) {
    rows = rows.filter((row) => row.sector === filter.sector);
  }

  if (filter.search) {
    const term = filter.search.toLowerCase();
    rows = rows.filter(
      (row) => row.symbol.toLowerCase().includes(term) || row.name.toLowerCase().includes(term)
    );
  }

  rows.sort((a, b) => {
    if (filter.sortBy === 'price_desc') return (b.currentPrice || 0) - (a.currentPrice || 0);
    if (filter.sortBy === 'change_desc') return (b.percentChange || 0) - (a.percentChange || 0);
    if (filter.sortBy === 'change_asc') return (a.percentChange || 0) - (b.percentChange || 0);
    if (filter.sortBy === 'volume_desc') return (b.volume || 0) - (a.volume || 0);
    return a.symbol.localeCompare(b.symbol);
  });

  return {
    rows,
    source: market.source,
    provider: market.provider,
    isLive: market.isLive,
    timestamp: market.timestamp,
    lastUpdated: market.lastUpdated,
    kathmanduTime: market.kathmanduTime,
    message: market.message,
  };
};

export const validateMarketSymbol = async (symbol: string): Promise<boolean> => {
  const upperSymbol = symbol.toUpperCase();
  const stock = await Stock.findOne({ symbol: upperSymbol, isActive: true }).lean();
  if (stock) return true;

  const market = await marketDataService.getStockBySymbol(upperSymbol);
  return Boolean(market.data);
};

export const getReliableStockBySymbol = async (symbol: string) =>
  marketDataService.getStockBySymbol(symbol.toUpperCase());

export const getLatestMarketPrice = async (symbol: string): Promise<MarketPriceResult> => {
  const upperSymbol = symbol.toUpperCase();
  try {
    return await marketDataService.getVerifiedMarketPrice(upperSymbol);
  } catch {
    // Fall back to persisted daily prices below.
  }

  const latest = await StockPrice.findOne({ symbol: upperSymbol }).sort({ date: -1 }).lean();
  if (latest?.close) {
    return {
      symbol: upperSymbol,
      price: latest.close,
      source: 'cached',
      provider: 'mongo_cache',
      isLive: false,
      timestamp: new Date().toISOString(),
      kathmanduTime: marketDataService.getKathmanduTimestamp(latest.date),
    };
  }

  throw new Error(`No market price available for ${upperSymbol}`);
};

export const getStockHistoryFromMarketData = async (symbol: string) => {
  return marketDataService.getStockHistory(symbol.toUpperCase());
};

const withSoftTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> => {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const buildMarketOverview = async () => {
  const market = await getReliableMarketRows();
  const stocks = await Stock.find({
    symbol: { $in: market.rows.map((row) => row.symbol) },
  }).lean();
  const stockMap = new Map(stocks.map((stock: any) => [stock.symbol, stock]));
  const stockDtos = market.rows.map((row) => rowToStockDto(row, stockMap.get(row.symbol)));

  const enrichmentTimeoutMs = Number(process.env.MARKET_OVERVIEW_ENRICH_TIMEOUT_MS || 6000);
  const [indexResponse, summaryResponse] = await Promise.all([
    withSoftTimeout(marketDataService.getNepseIndex(), enrichmentTimeoutMs),
    withSoftTimeout(marketDataService.getMarketSummary(), enrichmentTimeoutMs),
  ]);
  const firstIndex = Array.isArray(indexResponse?.data) ? indexResponse.data[0] : undefined;
  const summary = summaryResponse?.data;

  const nepseIndex = Number(firstIndex?.value ?? summary?.nepseIndex ?? 0);
  const indexChange = Number(firstIndex?.change ?? summary?.indexChange ?? 0);
  const indexChangePercent = Number(firstIndex?.changePercent ?? summary?.indexChangePercent ?? 0);
  const indexSource = firstIndex?.value
    ? indexResponse?.source
    : summary?.nepseIndex
    ? summaryResponse?.source
    : 'unavailable';
  const indexProvider = firstIndex?.value ? indexResponse?.provider : summary?.nepseIndex ? summaryResponse?.provider : undefined;
  const totalVolume = summary?.totalVolume ?? market.rows.reduce((sum, row) => sum + (row.volume || 0), 0);
  const totalTurnover = summary?.totalTurnover ?? market.rows.reduce((sum, row) => sum + (row.turnover || 0), 0);
  const totalTransactions = summary?.totalTransactions;
  const advancers = summary?.advancers ?? market.rows.filter((row) => (row.changePercent || 0) > 0).length;
  const decliners = summary?.decliners ?? market.rows.filter((row) => (row.changePercent || 0) < 0).length;
  const summaryMeta = summaryResponse?.meta || {};
  const marketMeta = (market as any).meta || {};

  const topGainers = [...stockDtos]
    .sort((a, b) => (b.percentChange || 0) - (a.percentChange || 0))
    .slice(0, 5);
  const topLosers = [...stockDtos]
    .sort((a, b) => (a.percentChange || 0) - (b.percentChange || 0))
    .slice(0, 5);
  const mostActive = [...stockDtos].sort((a, b) => (b.volume || 0) - (a.volume || 0)).slice(0, 5);

  return {
    nepseIndex,
    indexChange,
    indexChangePercent,
    totalVolume,
    totalTurnover,
    totalTransactions,
    advancers,
    decliners,
    unchanged: summary?.unchanged ?? Math.max(0, market.rows.length - advancers - decliners),
    topGainers,
    topLosers,
    mostActive,
    isMarketOpen: summary?.isMarketOpen ?? isMarketOpenNow(),
    indexSource,
    indexProvider,
    indexLastUpdated: firstIndex?.lastUpdated || summaryResponse?.lastUpdated,
    marketRowCount: market.rows.length,
    expectedMinimumRows: marketMeta.expectedMinimumRows || summaryMeta.expectedMinimumRows || 200,
    summarySource: summary?.summarySource || summaryMeta.summarySource,
    estimatedFields: summary?.estimatedFields || summaryMeta.estimatedFields || [],
    turnoverEstimated: Boolean(summary?.turnoverEstimated),
    volumeEstimated: Boolean(summary?.volumeEstimated),
    transactionsEstimated: Boolean(summary?.transactionsEstimated),
    source: market.source,
    provider: market.provider,
    isLive: market.isLive,
    timestamp: market.timestamp,
    lastUpdated: market.lastUpdated,
    kathmanduTime: market.kathmanduTime,
    message: market.message,
  };
};
