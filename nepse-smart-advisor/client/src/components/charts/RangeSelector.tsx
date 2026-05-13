import React from 'react';
import { ChartRange, chartRanges } from './chartUtils';

interface Props {
  value: ChartRange;
  onChange: (range: ChartRange) => void;
}

const RangeSelector: React.FC<Props> = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-1">
    {chartRanges.map((range) => (
      <button
        key={range}
        onClick={() => onChange(range)}
        className={`min-h-8 rounded-md border px-2.5 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-accent ${
          value === range
            ? 'border-accent bg-accent/15 text-accent'
            : 'border-white/10 text-slate-400 hover:border-accent/60 hover:text-slate-200'
        }`}
      >
        {range}
      </button>
    ))}
  </div>
);

export default RangeSelector;
