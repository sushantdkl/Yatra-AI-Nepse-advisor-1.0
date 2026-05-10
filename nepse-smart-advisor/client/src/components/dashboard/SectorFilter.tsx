import React from 'react';

const sectors = ['All', 'Banking', 'Hydropower', 'Insurance', 'Finance', 'Microfinance', 'Manufacturing'];

interface Props {
  selected: string;
  onChange: (sector: string) => void;
}

const SectorFilter: React.FC<Props> = ({ selected, onChange }) => {
  return (
    <div className="-mx-1 overflow-x-auto pb-1">
      <div className="flex gap-2 px-1 text-xs min-w-max">
        {sectors.map((s) => (
          <button
            key={s}
            onClick={() => onChange(s)}
            className={`px-3 py-1 rounded-full border whitespace-nowrap transition-colors ${
              selected === s
                ? 'border-sky-500 bg-sky-500/10 text-sky-300 shadow-[0_0_0_1px_rgba(56,189,248,0.25)]'
                : 'border-white/10 text-gray-200 hover:border-sky-500/60'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SectorFilter;
