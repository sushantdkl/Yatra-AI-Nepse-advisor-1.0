import React, { useEffect, useState } from 'react';
import stockService from '../../services/stockService';

interface Props {
  symbol: string;
}

const TechnicalAnalysis: React.FC<Props> = ({ symbol }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const res = await stockService.getTechnicals(symbol);
      setData(res);
    };
    load();
  }, [symbol]);

  if (!data) return <div className="h-40 bg-white/5 rounded-xl animate-pulse" />;

  return (
    <div className="bg-[#0B1520] border border-white/10 rounded-xl p-4 text-sm space-y-1">
      <div className="font-semibold mb-1">Technical Indicators</div>
      <div className="flex justify-between text-xs">
        <span>RSI</span>
        <span>{data.rsi?.toFixed(1)}</span>
      </div>
      <div className="flex justify-between text-xs">
        <span>MACD</span>
        <span>{data.macd.macd.at(-1)?.toFixed(2)}</span>
      </div>
      <div className="flex justify-between text-xs">
        <span>Bollinger Bands (last)</span>
        <span>
          {data.bollinger.lower.at(-1)?.toFixed(1)} / {data.bollinger.upper.at(-1)?.toFixed(1)}
        </span>
      </div>
    </div>
  );
};

export default TechnicalAnalysis;
