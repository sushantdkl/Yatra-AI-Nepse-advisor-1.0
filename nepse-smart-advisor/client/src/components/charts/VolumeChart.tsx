import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { StockPrice } from '../../types';
import { mapPricesToChartData } from '../../utils/technicalIndicators';
import { formatNumber, formatCrore } from '../../utils/formatters';

interface Props {
  prices: StockPrice[];
}

const VolumeChart: React.FC<Props> = ({ prices }) => {
  const data = useMemo(() => {
    return mapPricesToChartData(prices).map((d, idx, arr) => {
      const prev = arr[idx - 1];
      const isUp = prev ? d.close >= prev.close : true;
      return {
        ...d,
        isUp,
        label: new Date(d.date).toLocaleDateString('en-NP', { month: 'short', day: '2-digit' }),
      };
    });
  }, [prices]);

  return (
    <div className="h-40 bg-[#0B1520] border border-white/10 rounded-xl p-3 mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#9CA3AF' }}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#9CA3AF' }}
            tickLine={false}
            width={60}
            tickFormatter={(v) => formatNumber(v as number)}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(148,163,184,0.4)' }}
            labelStyle={{ fontSize: 11 }}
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
              const { fill, ...rest } = props;
              const color = props.payload.isUp ? '#22C55E' : '#EF4444';
              return <rect {...rest} fill={color} />;
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default VolumeChart;
