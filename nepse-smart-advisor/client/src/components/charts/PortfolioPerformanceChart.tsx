import React from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PortfolioSummary } from '../../types';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import StateCard from '../ui/StateCard';

interface Props {
  portfolio: PortfolioSummary | null;
}

const PortfolioPerformanceChart: React.FC<Props> = ({ portfolio }) => {
  const curve = portfolio?.equityCurve || [];
  const data = curve.length
    ? curve.map((item) => ({
        ...item,
        label: new Date(item.date).toLocaleDateString('en-NP', { month: 'short', day: '2-digit' }),
        value: item.cashBalance + item.realizedProfitLoss,
      }))
    : [
        {
          label: 'Start',
          value: portfolio?.startingBalance || 0,
          cashBalance: portfolio?.startingBalance || 0,
          realizedProfitLoss: 0,
        },
        {
          label: 'Now',
          value: portfolio?.totalValue || portfolio?.startingBalance || 0,
          cashBalance: portfolio?.balance || 0,
          realizedProfitLoss: portfolio?.realizedProfitLoss || 0,
        },
      ];

  if (!portfolio) return <div className="h-64 rounded-xl bg-white/5 animate-pulse" />;
  if (!data.some((item) => item.value > 0)) {
    return <StateCard title="No performance data" message="Place a virtual trade to build your performance curve." />;
  }

  const positive = data[data.length - 1].value >= data[0].value;

  return (
    <section className="rounded-xl border border-white/10 bg-[#050816] p-3">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-50">Portfolio Performance</h2>
        <p className="text-[11px] text-slate-500">Virtual value curve based on your trades and current holdings.</p>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} minTickGap={24} />
            <YAxis
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              width={70}
              tickFormatter={(value) => formatNumber(Number(value))}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.35)' }}
              formatter={(value: any) => [formatCurrency(Number(value)), 'Value']}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={positive ? '#22C55E' : '#EF4444'}
              fill={positive ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)'}
              dot={false}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default PortfolioPerformanceChart;
