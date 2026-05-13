import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StockPrice, TechnicalIndicators } from '../../types';
import { formatNumber } from '../../utils/formatters';
import StateCard from '../ui/StateCard';
import RangeSelector from './RangeSelector';
import { ChartRange, filterPricesByRange, toChartRows } from './chartUtils';

interface Props {
  prices: StockPrice[];
  indicators?: Partial<TechnicalIndicators>;
  loading?: boolean;
}

type IndicatorMode = 'MA' | 'RSI' | 'VOLUME' | 'VOLATILITY';

const TechnicalIndicatorChart: React.FC<Props> = ({ prices, indicators, loading }) => {
  const [range, setRange] = useState<ChartRange>('3M');
  const [mode, setMode] = useState<IndicatorMode>('MA');
  const data = useMemo(() => {
    const rows = toChartRows(filterPricesByRange(prices, range));
    return rows.map((row, index) => {
      const slice = rows.slice(Math.max(0, index - 9), index + 1);
      const avg = slice.reduce((sum, item) => sum + item.close, 0) / Math.max(1, slice.length);
      const volatility =
        slice.reduce((sum, item) => sum + Math.abs(item.percentChange || 0), 0) / Math.max(1, slice.length);
      return {
        ...row,
        ma10: avg,
        rsi: indicators?.rsi ?? 50,
        volatility,
      };
    });
  }, [prices, range, indicators?.rsi]);

  if (loading) return <div className="h-64 rounded-xl bg-white/5 animate-pulse" />;
  if (!prices.length) return <StateCard title="No technical data" message="Technical chart inputs are not available yet." />;

  return (
    <section className="rounded-xl border border-white/10 bg-[#050816] p-3">
      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-50">Technical Signals</h2>
          <p className="text-[11px] text-slate-500">Moving average, RSI, volume trend, and volatility</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {(['MA', 'RSI', 'VOLUME', 'VOLATILITY'] as IndicatorMode[]).map((item) => (
              <button
                key={item}
                onClick={() => setMode(item)}
                className={`min-h-8 rounded-md border px-2.5 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-accent ${
                  mode === item
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-white/10 text-slate-400 hover:border-accent/60'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <RangeSelector value={range} onChange={setRange} />
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'VOLUME' ? (
            <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <XAxis dataKey="label" minTickGap={24} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} tickFormatter={(v) => formatNumber(Number(v))} />
              <Tooltip contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }} />
              <Bar dataKey="volume" fill="#38BDF8" radius={[2, 2, 0, 0]} />
            </BarChart>
          ) : mode === 'VOLATILITY' ? (
            <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <XAxis dataKey="label" minTickGap={24} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }} />
              <Area dataKey="volatility" stroke="#F59E0B" fill="rgba(245,158,11,0.18)" dot={false} />
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <XAxis dataKey="label" minTickGap={24} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }} />
              {mode === 'MA' ? (
                <>
                  <Line dataKey="close" stroke="#38BDF8" dot={false} strokeWidth={1.5} />
                  <Line dataKey="ma10" stroke="#F59E0B" dot={false} strokeWidth={1.5} />
                </>
              ) : (
                <Line dataKey="rsi" stroke="#F59E0B" dot={false} strokeWidth={1.8} />
              )}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default TechnicalIndicatorChart;
