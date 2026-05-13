import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { MarketSourceStatus, StockPrice } from '../../types';
import { formatNumber, formatCrore } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import StateCard from '../ui/StateCard';
import RangeSelector from './RangeSelector';
import { ChartRange, filterPricesByRange, toChartRows } from './chartUtils';

interface Props {
  prices: StockPrice[];
  source?: MarketSourceStatus;
  lastUpdated?: string;
  loading?: boolean;
  height?: number;
  title?: string;
}

const VolumeChart: React.FC<Props> = ({
  prices,
  source,
  lastUpdated,
  loading,
  height = 220,
  title = 'Volume Trend',
}) => {
  const [range, setRange] = useState<ChartRange>('3M');
  const data = useMemo(() => {
    return toChartRows(filterPricesByRange(prices, range)).map((d, idx, arr) => {
      const prev = arr[idx - 1];
      const isUp = prev ? d.close >= prev.close : true;
      return { ...d, isUp };
    });
  }, [prices, range]);

  if (loading) return <div className="h-56 rounded-xl bg-white/5 animate-pulse" />;
  if (!prices.length) {
    return <StateCard title="No volume data" message="Volume history is not available for this symbol yet." />;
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
      <div style={{ height }} className="min-h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              minTickGap={20}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              width={60}
              tickFormatter={(v) => formatNumber(v as number)}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
              labelStyle={{ fontSize: 11, color: '#CBD5E1' }}
              formatter={(val: any, key: any) => {
                if (key === 'volume') return [formatNumber(val as number), 'Volume'];
                if (key === 'turnover') return [formatCrore(val as number), 'Turnover'];
                return [val, key];
              }}
            />
            <Bar
              dataKey="volume"
              radius={[2, 2, 0, 0]}
              shape={(props: any) => {
                const { payload, fill: _fill, ...rest } = props;
                const color = payload.isUp ? '#22C55E' : '#EF4444';
                return <rect {...rest} fill={color} />;
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default VolumeChart;
