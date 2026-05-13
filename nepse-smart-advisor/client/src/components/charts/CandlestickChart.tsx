import React, { useMemo, useState } from 'react';
import { Bar, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MarketSourceStatus, StockPrice } from '../../types';
import { formatNumber, formatPrice } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import StateCard from '../ui/StateCard';
import RangeSelector from './RangeSelector';
import { ChartRange, filterPricesByRange, toChartRows } from './chartUtils';

interface Props {
  prices: StockPrice[];
  source?: MarketSourceStatus;
  lastUpdated?: string;
  loading?: boolean;
}

const CandlestickShape = (props: any) => {
  const { x, y, width, height, payload } = props;
  const color = payload.priceDirection ? '#22C55E' : '#EF4444';
  const center = x + width / 2;
  const bodyHeight = Math.max(2, height);
  return (
    <g>
      <line x1={center} x2={center} y1={payload.wickYHigh ?? y} y2={payload.wickYLow ?? y + height} stroke={color} />
      <rect x={x + width * 0.25} y={y} width={width * 0.5} height={bodyHeight} rx={1.5} fill={color} />
    </g>
  );
};

const CandlestickChart: React.FC<Props> = ({ prices, source, lastUpdated, loading }) => {
  const [range, setRange] = useState<ChartRange>('3M');
  const data = useMemo(() => toChartRows(filterPricesByRange(prices, range)), [prices, range]);

  if (loading) return <div className="h-80 rounded-xl bg-white/5 animate-pulse" />;
  if (!prices.length) return <StateCard title="No OHLC data" message="Candlestick data is not available yet." />;

  const values = data.flatMap((row) => [row.high, row.low, row.open, row.close]).filter(Number.isFinite);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const bodyData = data.map((row) => ({
    ...row,
    bodyRange: [row.bodyLow, row.bodyHigh],
  }));

  return (
    <section className="rounded-xl border border-white/10 bg-[#050816] p-3">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-50">Yatra OHLC Chart</h2>
          {lastUpdated && <p className="text-[11px] text-slate-500">Last updated {lastUpdated}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeSelector value={range} onChange={setRange} />
          <MarketSourceBadge source={source} lastUpdated={lastUpdated} />
        </div>
      </div>
      <div className="h-80 min-h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={bodyData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <XAxis dataKey="label" minTickGap={24} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
            <YAxis
              domain={[min * 0.995, max * 1.005]}
              width={64}
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              tickFormatter={(value) => formatNumber(Number(value))}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }}
              formatter={(value: any, key: any) => {
                if (key === 'bodyRange') return [Array.isArray(value) ? value.map((v) => formatPrice(v)).join(' - ') : value, 'Body'];
                return [value, key];
              }}
              labelFormatter={(label) => `Date ${label}`}
            />
            <Bar dataKey="bodyRange" shape={<CandlestickShape />} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        This is a practical OHLC approximation built with Yatra charts, not an official TradingView widget.
      </p>
    </section>
  );
};

export default CandlestickChart;
