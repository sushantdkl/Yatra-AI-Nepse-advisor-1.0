import { StockPrice } from '../../types';

export type ChartRange = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y';

export const RANGE_DAYS: Record<ChartRange, number> = {
  '1D': 1,
  '1W': 7,
  '1M': 30,
  '3M': 90,
  '6M': 180,
  '1Y': 365,
};

export const chartRanges: ChartRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y'];

export const filterPricesByRange = (prices: StockPrice[], range: ChartRange) => {
  if (!prices.length) return [];
  const sorted = [...prices].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  if (range === '1D') return sorted.slice(-1);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RANGE_DAYS[range]);
  const filtered = sorted.filter((price) => new Date(price.date) >= cutoff);
  return filtered.length ? filtered : sorted.slice(-Math.min(sorted.length, RANGE_DAYS[range]));
};

export const toChartRows = (prices: StockPrice[]) =>
  prices.map((price, index) => {
    const prev = prices[index - 1];
    const typical = (price.high + price.low + price.close) / 3;
    return {
      ...price,
      label: new Date(price.date).toLocaleDateString('en-NP', { month: 'short', day: '2-digit' }),
      timestamp: price.date,
      bodyLow: Math.min(price.open || price.close, price.close),
      bodyHigh: Math.max(price.open || price.close, price.close),
      wickLow: price.low || price.close,
      wickHigh: price.high || price.close,
      priceDirection: prev ? price.close >= prev.close : true,
      typical,
    };
  });
