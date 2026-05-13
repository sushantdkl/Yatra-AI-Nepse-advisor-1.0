import React, { useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StockPrice, MarketSourceStatus } from '../../types';
import { formatNumber, formatPrice } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import StateCard from '../ui/StateCard';
import RangeSelector from './RangeSelector';
import { ChartRange, filterPricesByRange, toChartRows } from './chartUtils';

interface Props {
  prices: StockPrice[];
  title?: string;
  source?: MarketSourceStatus;
  lastUpdated?: string;
  loading?: boolean;
  height?: number;
}

const PriceLineChart: React.FC<Props> = ({
  prices,
  title = 'Price Chart',
  source,
  lastUpdated,
  loading,
  height = 300,
}) => {
  const [range, setRange] = useState<ChartRange>('3M');
  const data = useMemo(() => toChartRows(filterPricesByRange(prices, range)), [prices, range]);
  const trendUp = data.length >= 2 ? data[data.length - 1].close >= data[0].close : true;

  if (loading) return <div className="h-72 rounded-xl bg-white/5 animate-pulse" />;
  if (!prices.length) {
    return <StateCard title="No chart data" message="Price history is not available for this symbol yet." />;
  }

  return (
    <section className="rounded-xl border border-white/10 bg-[#050816] p-3">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-50">{title}</h2>
          {lastUpdated && <p className="text-[11px] text-slate-500">Last updated {lastUpdated}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeSelector value={range} onChange={setRange} />
          <MarketSourceBadge source={source} lastUpdated={lastUpdated} />
        </div>
      </div>

      <div style={{ height }} className="min-h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <XAxis dataKey="label" minTickGap={24} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
            <YAxis
              domain={['auto', 'auto']}
              width={64}
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              tickFormatter={(value) => formatNumber(Number(value))}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }}
              labelStyle={{ fontSize: 11, color: '#CBD5E1' }}
              formatter={(value: any, key: any) => {
                if (['close', 'open', 'high', 'low'].includes(key)) return [formatPrice(Number(value)), key.toUpperCase()];
                if (key === 'volume') return [formatNumber(Number(value)), 'Volume'];
                return [value, key];
              }}
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke={trendUp ? '#22C55E' : '#EF4444'}
              fill={trendUp ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)'}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default PriceLineChart;
