import React, { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  BarChart,
  Bar,
  AreaChart,
  Area,
} from 'recharts';
import { StockPrice, TechnicalIndicators } from '../../types';
import { mapPricesToChartData } from '../../utils/technicalIndicators';

interface Props {
  prices: StockPrice[];
  indicators?: Partial<TechnicalIndicators>;
}

type IndicatorView = 'RSI' | 'MACD' | 'BOLLINGER';

const IndicatorChart: React.FC<Props> = ({ prices, indicators }) => {
  const [view, setView] = useState<IndicatorView>('RSI');

  const data = useMemo(() => mapPricesToChartData(prices), [prices]);

  return (
    <div className="bg-[#0B1520] border border-white/10 rounded-xl p-3 flex flex-col gap-2 mt-3">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-gray-400">Indicators</span>
        <div className="flex gap-1">
          {(['RSI', 'MACD', 'BOLLINGER'] as IndicatorView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-2 py-0.5 rounded-full border text-[10px] transition-colors ${
                view === v
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-white/10 text-gray-300 hover:border-accent/60'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          {view === 'RSI' && (
            <LineChart data={data} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
              <XAxis dataKey="date" hide />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
              <ReferenceLine y={70} stroke="#F97316" strokeDasharray="3 3" />
              <ReferenceLine y={30} stroke="#22C55E" strokeDasharray="3 3" />
              <Tooltip
                contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
                labelStyle={{ fontSize: 11 }}
              />
              <Line type="monotone" dataKey="rsi" stroke="#FACC15" dot={false} strokeWidth={1.5} />
            </LineChart>
          )}

          {view === 'MACD' && (
            <BarChart data={data} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
              <XAxis dataKey="date" hide />
              <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
                labelStyle={{ fontSize: 11 }}
              />
              <Bar dataKey="macdHistogram" fill="#22C55E" />
              <Line type="monotone" dataKey="macd" stroke="#60A5FA" dot={false} strokeWidth={1.2} />
              <Line type="monotone" dataKey="macdSignal" stroke="#F97316" dot={false} strokeWidth={1.2} />
            </BarChart>
          )}

          {view === 'BOLLINGER' && (
            <AreaChart data={data} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
              <XAxis dataKey="date" hide />
              <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
                labelStyle={{ fontSize: 11 }}
              />
              <Area
                type="monotone"
                dataKey="close"
                stroke="#38BDF8"
                fill="rgba(56,189,248,0.12)"
                strokeWidth={1.4}
                dot={false}
              />
              <Line type="monotone" dataKey="bollingerUpper" stroke="#F97316" dot={false} strokeWidth={1} />
              <Line type="monotone" dataKey="bollingerLower" stroke="#22C55E" dot={false} strokeWidth={1} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default IndicatorChart;
