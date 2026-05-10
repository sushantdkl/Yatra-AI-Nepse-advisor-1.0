import { StockPrice } from '../types';

// Shared mapping for price and volume series used by charts

export const mapPricesToChartData = (prices: StockPrice[]) =>
  prices.map((p) => ({
    date: new Date(p.date).toISOString(),
    close: p.close,
    open: p.open,
    high: p.high,
    low: p.low,
    volume: p.volume,
    turnover: p.turnover,
  }));

// Lightweight signal color used by some older components

export const signalColor = (signal: string) => {
  switch (signal) {
    case 'STRONG_BUY':
      return 'bg-emerald-500 text-black';
    case 'BUY':
      return 'bg-emerald-500/20 text-emerald-300';
    case 'HOLD':
      return 'bg-amber-500/20 text-amber-300';
    case 'SELL':
      return 'bg-orange-500/20 text-orange-300';
    case 'STRONG_SELL':
      return 'bg-red-600/80 text-white';
    default:
      return 'bg-slate-700 text-slate-100';
  }
};

// Frontend-only helpers that interpret indicator values for display

export const getRSIStatus = (rsi: number): 'Oversold' | 'Neutral' | 'Overbought' => {
  if (!Number.isFinite(rsi)) return 'Neutral';
  if (rsi <= 30) return 'Oversold';
  if (rsi >= 70) return 'Overbought';
  return 'Neutral';
};

export const getMACDSignal = (macd: number, signal: number): 'Bullish' | 'Bearish' | 'Neutral' => {
  if (!Number.isFinite(macd) || !Number.isFinite(signal)) return 'Neutral';
  if (macd > signal) return 'Bullish';
  if (macd < signal) return 'Bearish';
  return 'Neutral';
};

export const getBollingerPosition = (
  price: number,
  upper: number,
  lower: number
): 'Upper' | 'Middle' | 'Lower' | 'Unknown' => {
  if (!Number.isFinite(price) || !Number.isFinite(upper) || !Number.isFinite(lower) || upper === lower) {
    return 'Unknown';
  }
  const range = upper - lower;
  const normalized = (price - lower) / range;
  if (normalized >= 0.66) return 'Upper';
  if (normalized <= 0.33) return 'Lower';
  return 'Middle';
};

export const getOverallSignal = (technicalScore: number): 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL' => {
  const score = Number.isFinite(technicalScore) ? technicalScore : 50;
  if (score >= 85) return 'STRONG_BUY';
  if (score >= 65) return 'BUY';
  if (score >= 45) return 'HOLD';
  if (score >= 25) return 'SELL';
  return 'STRONG_SELL';
};
