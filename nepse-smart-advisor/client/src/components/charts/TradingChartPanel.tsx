import React, { useMemo } from 'react';
import { Activity, BarChart3, Gauge, TrendingDown, TrendingUp } from 'lucide-react';
import { MarketSourceStatus, Recommendation, Stock, StockPrice, TechnicalIndicators } from '../../types';
import { formatNumber, formatPercent, formatPrice } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import CandlestickChart from './CandlestickChart';
import PriceLineChart from './PriceLineChart';
import TechnicalIndicatorChart from './TechnicalIndicatorChart';
import VolumeChart from './VolumeChart';

interface Props {
  stock: Stock | null;
  prices: StockPrice[];
  recommendation?: Recommendation | null;
  technicals?: Partial<TechnicalIndicators>;
  source?: MarketSourceStatus;
  provider?: string;
  lastUpdated?: string;
  loading?: boolean;
  actions?: React.ReactNode;
}

const classifyInsight = (
  stock: Stock | null,
  recommendation?: Recommendation | null,
  technicals?: Partial<TechnicalIndicators>
) => {
  const change = stock?.percentChange ?? stock?.latestPrice?.percentChange ?? 0;
  const volume = stock?.volume ?? stock?.latestPrice?.volume ?? 0;
  const rsi = technicals?.rsi ?? 50;

  if (Math.abs(change) >= 3 || rsi >= 75 || rsi <= 25) return 'High volatility';
  if (change > 0.5) return 'Bullish momentum';
  if (change < -0.5) return 'Bearish pressure';
  if (volume <= 0) return 'Low volume caution';
  if (recommendation?.signal?.includes('BUY')) return 'Bullish momentum';
  if (recommendation?.signal?.includes('SELL')) return 'Bearish pressure';
  return 'Neutral movement';
};

const TradingChartPanel: React.FC<Props> = ({
  stock,
  prices,
  recommendation,
  technicals,
  source,
  provider,
  lastUpdated,
  loading,
  actions,
}) => {
  const currentPrice = stock?.currentPrice ?? stock?.latestPrice?.close ?? recommendation?.currentPrice ?? 0;
  const changePct = stock?.percentChange ?? stock?.latestPrice?.percentChange ?? 0;
  const insight = useMemo(() => classifyInsight(stock, recommendation, technicals), [stock, recommendation, technicals]);
  const volatility = useMemo(() => {
    if (!prices.length) return 0;
    const recent = prices.slice(-10);
    return recent.reduce((sum, price) => sum + Math.abs(price.percentChange || 0), 0) / recent.length;
  }, [prices]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4 lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Yatra Trading Chart</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-50">{stock?.symbol || 'Select Symbol'}</h2>
              <p className="text-xs text-slate-400">{stock?.name || 'Search a stock to begin technical analysis'}</p>
            </div>
            <MarketSourceBadge source={source} provider={provider} lastUpdated={lastUpdated} />
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <p className="text-[11px] text-slate-500">LTP</p>
              <p className="text-2xl font-semibold text-slate-50">{formatPrice(currentPrice)}</p>
              <p className={changePct >= 0 ? 'text-xs text-emerald-300' : 'text-xs text-red-300'}>
                {formatPercent(changePct)}
              </p>
            </div>
            <div className="text-xs text-slate-400">
              <p>Volume {formatNumber(stock?.volume ?? stock?.latestPrice?.volume ?? 0)}</p>
              <p>Sector {stock?.sector || 'Unknown'}</p>
            </div>
            {actions && <div className="ml-auto flex flex-wrap gap-2">{actions}</div>}
          </div>
        </div>

        {[
          { label: 'AI Insight', value: insight, icon: Activity },
          { label: 'RSI', value: (technicals?.rsi ?? 50).toFixed(1), icon: Gauge },
          { label: 'Volatility', value: `${volatility.toFixed(2)}%`, icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl border border-white/10 bg-[#050816] p-4">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-3 text-lg font-semibold text-slate-50">{item.value}</p>
              <p className="mt-1 text-[11px] text-slate-500">Educational insight only, not financial advice.</p>
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <CandlestickChart prices={prices} source={source} lastUpdated={lastUpdated} loading={loading} />
        <PriceLineChart prices={prices} source={source} lastUpdated={lastUpdated} loading={loading} title="Price and Trend" />
      </div>

      <VolumeChart prices={prices} source={source} lastUpdated={lastUpdated} loading={loading} />

      <TechnicalIndicatorChart prices={prices} indicators={technicals} loading={loading} />
    </div>
  );
};

export default TradingChartPanel;
