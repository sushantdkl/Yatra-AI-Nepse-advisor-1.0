import React, { useMemo } from 'react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';

interface Props {
  values: number[];
  positive?: boolean;
  height?: number;
}

const MiniSparkline: React.FC<Props> = ({ values, positive, height = 42 }) => {
  const data = useMemo(() => values.map((value, index) => ({ index, value })), [values]);
  const isPositive = positive ?? (values.length > 1 ? values[values.length - 1] >= values[0] : true);

  if (!values.length) return <div style={{ height }} className="rounded bg-white/5" />;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 0, top: 4, bottom: 4 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={isPositive ? '#22C55E' : '#EF4444'}
            dot={false}
            strokeWidth={1.8}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MiniSparkline;
