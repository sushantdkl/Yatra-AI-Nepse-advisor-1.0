import axios, { AxiosError, AxiosInstance } from 'axios';
import {
  DataSourceStatus,
  MarketProviderName,
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedStockHistoryPoint,
  SourceAwareResponse,
} from '../../types/marketData';

export const getMarketTimezone = (): string => process.env.MARKET_TIMEZONE || 'Asia/Kathmandu';

export const getKathmanduTimestamp = (date = new Date()): string =>
  date.toLocaleString('en-NP', {
    timeZone: getMarketTimezone(),
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

export const getIsoDate = (value?: unknown): string => {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return new Date().toISOString();
};

export const toNumber = (value: unknown, fallback = 0): number => {
  const normalized =
    typeof value === 'string'
      ? value.replace(/,/g, '').replace(/%/g, '').trim()
      : value;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getFirstValue = (source: any, keys: string[]): unknown => {
  for (const key of keys) {
    if (source && source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
};

export const normalizeArray = (data: unknown): any[] => {
  if (Array.isArray(data)) return data;
  const record = data as any;
  if (!record || typeof record !== 'object') return [];

  const candidates = [
    record.data,
    record.result,
    record.liveMarket,
    record.live,
    record.stocks,
    record.content,
    record.items,
    record.payload,
    record.records,
    record.gainers,
    record.losers,
    record.topGainers,
    record.topLosers,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }

  return [];
};

export const createHttpClient = (baseURL: string, timeoutMs?: number): AxiosInstance =>
  axios.create({
    baseURL: baseURL.replace(/\/+$/, ''),
    timeout: timeoutMs || Number(process.env.MARKET_PROVIDER_TIMEOUT_MS || 5000),
    headers: {
      'User-Agent': 'Yatra-Smart-Advisor/2.0',
    },
  });

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof AxiosError) {
    const message = (error.response?.data as any)?.message || error.message;
    return message || 'Provider request failed';
  }
  if (error instanceof Error) return error.message;
  return 'Unknown error';
};

export const NEPAL_TIME_OFFSET_MINUTES = 5 * 60 + 45;

export const getNepalOffsetDate = (date = new Date()): Date =>
  new Date(date.getTime() + NEPAL_TIME_OFFSET_MINUTES * 60_000);

export const parseKathmanduDateTime = (value?: string): string => {
  const trimmed = value?.trim();
  if (!trimmed) return new Date().toISOString();

  const match = trimmed.match(
    /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/i
  );
  if (match) {
    const [, y, m, d, h, min, sec] = match;
    const kathmanduAsUtc = Date.UTC(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(h),
      Number(min),
      Number(sec || 0)
    );
    return new Date(kathmanduAsUtc - NEPAL_TIME_OFFSET_MINUTES * 60_000).toISOString();
  }

  return getIsoDate(trimmed.replace(/\//g, '-'));
};

export const isMarketOpenNow = (date = new Date()): boolean => {
  const npt = getNepalOffsetDate(date);
  const day = npt.getUTCDay();
  const minutesSinceMidnight = npt.getUTCHours() * 60 + npt.getUTCMinutes();
  return day >= 1 && day <= 5 && minutesSinceMidnight >= 11 * 60 && minutesSinceMidnight < 15 * 60;
};

export const createResponse = <T>(args: {
  data?: T;
  source: DataSourceStatus;
  provider: MarketProviderName;
  isLive?: boolean;
  success?: boolean;
  message: string;
  lastUpdated?: string;
  error?: string;
  meta?: Record<string, unknown>;
}): SourceAwareResponse<T> => {
  const lastUpdated = args.lastUpdated || new Date().toISOString();
  return {
    success: args.success ?? args.source !== 'unavailable',
    data: args.data,
    source: args.source,
    provider: args.provider,
    isLive: Boolean(args.isLive),
    message: args.message,
    error: args.error,
    meta: args.meta,
    timestamp: new Date().toISOString(),
    lastUpdated,
    kathmanduTime: getKathmanduTimestamp(new Date(lastUpdated)),
  };
};

export const normalizeQuote = (item: any, fallbackDate?: string): NormalizedMarketStock | null => {
  const symbol = String(
    getFirstValue(item, [
      'symbol',
      'Symbol',
      'stockSymbol',
      'securitySymbol',
      'companySymbol',
      'company_symbol',
      'ticker',
      's',
    ]) || ''
  )
    .trim()
    .toUpperCase();

  if (!symbol) return null;

  const ltp = toNumber(
    getFirstValue(item, [
      'ltp',
      'LTP',
      'lastTradedPrice',
      'lastUpdatedPrice',
      'last_traded_price',
      'Last Traded Price',
      'price',
      'Price',
      'close',
      'Close',
      'closingPrice',
      'closePrice',
    ])
  );
  const previousClose = toNumber(
    getFirstValue(item, [
      'previousClose',
      'prevClose',
      'previous_closing',
      'Previous Closing',
      'closingPrice',
      'closePrice',
      'close',
      'Close',
    ]),
    ltp
  );
  const change = toNumber(
    getFirstValue(item, ['change', 'Change', 'priceChange', 'pointChange', 'difference', 'Difference']),
    ltp - previousClose
  );
  const changePercent = toNumber(
    getFirstValue(item, [
      'changePercent',
      'percentChange',
      'percentageChange',
      'perChange',
      'Percent Change',
      '% Change',
      'percent_change',
    ]),
    previousClose > 0 ? (change / previousClose) * 100 : 0
  );
  const open = toNumber(getFirstValue(item, ['open', 'Open', 'openPrice']), ltp);
  const high = toNumber(getFirstValue(item, ['high', 'High', 'highPrice']), ltp);
  const low = toNumber(getFirstValue(item, ['low', 'Low', 'lowPrice']), ltp);
  const volume = toNumber(
    getFirstValue(item, ['volume', 'Volume', 'totalVolume', 'tradedQuantity', 'qty', 'Qty'])
  );
  const turnover = toNumber(
    getFirstValue(item, ['turnover', 'Turnover', 'totalTradedValue', 'value', 'totalTradeValue']),
    ltp * volume
  );
  const lastUpdated = getIsoDate(
    getFirstValue(item, ['lastUpdated', 'last_updated', 'updatedAt', 'date', 'businessDate']) || fallbackDate
  );

  return {
    symbol,
    companyName: String(
      getFirstValue(item, [
        'companyName',
        'name',
        'Name',
        'securityName',
        'company',
        'stockName',
        'Company Name',
      ]) || symbol
    ),
    sector: getFirstValue(item, ['sector', 'sectorName', 'Sector']) as string | undefined,
    ltp,
    open,
    high,
    low,
    change,
    changePercent,
    volume,
    turnover,
    lastUpdated,
    previousClose,
    openPrice: open,
    highPrice: high,
    lowPrice: low,
    lastUpdatedPrice: ltp,
    closingPrice: previousClose,
    totalVolume: volume,
    totalTradedValue: turnover,
  };
};

export const normalizeQuotes = (data: unknown): NormalizedMarketStock[] =>
  normalizeArray(data).map((item) => normalizeQuote(item)).filter(Boolean) as NormalizedMarketStock[];

export const normalizeCompany = (item: any): NormalizedCompany | null => {
  const symbol = String(
    getFirstValue(item, ['symbol', 'Symbol', 'stockSymbol', 'securitySymbol', 'companySymbol']) || ''
  )
    .trim()
    .toUpperCase();
  if (!symbol) return null;
  return {
    symbol,
    companyName: String(getFirstValue(item, ['companyName', 'name', 'Name', 'securityName']) || symbol),
    sector: getFirstValue(item, ['sector', 'sectorName', 'Sector']) as string | undefined,
    securityId: getFirstValue(item, ['securityId', 'id', 'companyId']) as string | number | undefined,
  };
};

export const normalizeHistoryPoint = (item: any, symbol: string): NormalizedStockHistoryPoint | null => {
  const close = toNumber(getFirstValue(item, ['close', 'Close', 'ltp', 'lastTradedPrice', 'price']));
  const date = getIsoDate(getFirstValue(item, ['date', 'businessDate', 'lastUpdated', 'updatedAt']));
  if (!close && !date) return null;
  const previousClose = toNumber(getFirstValue(item, ['previousClose', 'prevClose']), close);
  const change = toNumber(getFirstValue(item, ['change', 'priceChange']), close - previousClose);
  return {
    symbol: symbol.toUpperCase(),
    date,
    open: toNumber(getFirstValue(item, ['open', 'Open']), close),
    high: toNumber(getFirstValue(item, ['high', 'High']), close),
    low: toNumber(getFirstValue(item, ['low', 'Low']), close),
    close,
    volume: toNumber(getFirstValue(item, ['volume', 'Volume', 'totalVolume'])),
    turnover: toNumber(getFirstValue(item, ['turnover', 'Turnover', 'totalTradedValue'])),
    change,
    changePercent: toNumber(
      getFirstValue(item, ['changePercent', 'percentChange', 'percentageChange']),
      previousClose > 0 ? (change / previousClose) * 100 : 0
    ),
  };
};
