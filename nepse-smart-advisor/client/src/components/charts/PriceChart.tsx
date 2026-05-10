import React, { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { StockPrice } from '../../types';
import { mapPricesToChartData } from '../../utils/technicalIndicators';
import { formatDate, formatPrice, formatNumber } from '../../utils/formatters';

interface Props {
  prices: StockPrice[];
}

type Period = '1W' | '1M' | '3M' | '6M' | '1Y';

const PERIOD_DAYS: Record<Period, number> = {
  '1W': 7,
  '1M': 30,
  '3M': 90,
  '6M': 180,
  '1Y': 365,
};

const PriceChart: React.FC<Props> = ({ prices }) => {
  const [period, setPeriod] = useState<Period>('3M');

  const data = useMemo(() => {
    const mapped = mapPricesToChartData(prices);
    const days = PERIOD_DAYS[period];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return mapped
      .filter((d) => new Date(d.date) >= cutoff)
      .map((d) => ({
        ...d,
        label: formatDate(d.date),
      }));
  }, [prices, period]);

  const trendUp = data.length >= 2 && data[data.length - 1].close >= data[0].close;

  if (!prices.length) {
    return <div className="h-64 bg-[#0B1520] border border-white/10 rounded-xl animate-pulse" />;
  }

  return (
    <div className="h-64 bg-[#0B1520] border border-white/10 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-gray-400">Price History</span>
        <div className="flex gap-1">
          {(['1W', '1M', '3M', '6M', '1Y'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-2 py-0.5 rounded-full border text-[10px] transition-colors ${
                period === p
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-white/10 text-gray-300 hover:border-accent/60'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#9CA3AF' }}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 10, fill: '#9CA3AF' }}
            tickLine={false}
            width={60}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
            labelStyle={{ fontSize: 11 }}
            formatter={(val: any, key: any) => {
              switch (key) {
                case 'close':
                  return [formatPrice(val as number), 'Close'];
                case 'open':
                  return [formatPrice(val as number), 'Open'];
                case 'high':
                  return [formatPrice(val as number), 'High'];
                case 'low':
                  return [formatPrice(val as number), 'Low'];
                case 'volume':
                  return [formatNumber(val as number), 'Volume'];
                default:
                  return [val, key];
              }
            }}
          />
          <Area
            type="monotone"
            dataKey="close"
            stroke={trendUp ? '#22C55E' : '#F97316'}
            fill={trendUp ? 'rgba(34,197,94,0.18)' : 'rgba(249,115,22,0.18)'}
            strokeWidth={1.5}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceChart;
