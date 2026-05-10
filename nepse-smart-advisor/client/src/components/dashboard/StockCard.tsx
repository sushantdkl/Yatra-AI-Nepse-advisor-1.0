import React from 'react';
import { Link } from 'react-router-dom';
import { Recommendation, Stock } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import { signalColor } from '../../utils/technicalIndicators';

interface Props {
  stock: Stock;
  recommendation?: Recommendation;
}

const StockCardComponent: React.FC<Props> = ({ stock, recommendation }) => {
  const latest = stock.latestPrice;
  return (
    <Link
      to={`/stocks/${stock.symbol}`}
      className="bg-[#0B1520] border border-white/10 rounded-xl p-3 hover:border-accent transition-colors flex flex-col gap-1"
    >
      <div className="flex justify-between items-center text-sm">
        <div>
          <div className="font-semibold">{stock.symbol}</div>
          <div className="text-xs text-gray-400">{stock.name}</div>
        </div>
        {recommendation && (
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${signalColor(recommendation.signal)} bg-opacity-80`}>
            {recommendation.signal.replace('_', ' ')}
          </span>
        )}
      </div>
      {latest && (
        <div className="flex justify-between items-end mt-2 text-xs">
          <div>
            <div className="text-gray-400">Last</div>
            <div className="font-semibold">{formatCurrency(latest.close)}</div>
          </div>
          <div className={latest.percentChange >= 0 ? 'text-green-400' : 'text-red-400'}>
            {formatPercent(latest.percentChange)}
          </div>
        </div>
      )}
    </Link>
  );
};

const StockCard = React.memo(StockCardComponent);

export default StockCard;
