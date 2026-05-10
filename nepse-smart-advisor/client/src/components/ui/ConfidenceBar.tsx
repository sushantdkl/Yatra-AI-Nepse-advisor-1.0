import React from 'react';

interface ConfidenceBarProps {
  score: number; // 0-100
  className?: string;
}

const getColor = (score: number) => {
  if (score <= 33) return '#ef4444'; // red
  if (score <= 66) return '#facc15'; // yellow
  return '#22c55e'; // green
};

const ConfidenceBar: React.FC<ConfidenceBarProps> = ({ score, className = '' }) => {
  const clamped = Math.min(100, Math.max(0, score));
  const color = getColor(clamped);

  return (
    <div className={`w-full flex items-center gap-2 ${className}`}>
      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${clamped}%`, background: `linear-gradient(90deg, #ef4444 0%, #facc15 50%, #22c55e 100%)`, maskImage: `linear-gradient(90deg, black 0%, black ${clamped}%, transparent ${clamped}%)`, WebkitMaskImage: `linear-gradient(90deg, black 0%, black ${clamped}%, transparent ${clamped}%)` }}
        />
      </div>
      <span className="text-[10px] text-slate-300 min-w-[2.5rem] text-right">{clamped.toFixed(0)}%</span>
    </div>
  );
};

export default ConfidenceBar;
