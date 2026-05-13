import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Stock, Recommendation } from '../../types';
import { useMarket } from '../../context/MarketContext';
import { formatNumber, formatPrice, formatPercent, getSignalColor, getSignalLabel } from '../../utils/formatters';

interface Props {
  stock: Stock;
  recommendation?: Recommendation;
}

const StockCardComponent: React.FC<Props> = ({ stock, recommendation }) => {
  const navigate = useNavigate();
  const { livePrices } = useMarket();

  const live = livePrices[stock.symbol];
  const price = live?.price ?? stock.currentPrice ?? stock.latestPrice?.close ?? 0;
  const changePct = live?.changePercent ?? stock.percentChange ?? 0;

  const signal = recommendation?.signal;

  return (
    <button
      onClick={() => navigate(`/stocks/${stock.symbol}`)}
      className="w-full text-left bg-[#0B1520] border border-white/10 hover:border-accent/70 rounded-xl p-3 flex flex-col gap-2 transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">{stock.symbol}</div>
          <div className="text-[11px] text-gray-400 line-clamp-1">{stock.name}</div>
        </div>
        {signal && (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSignalColor(signal)}`}
          >
            {getSignalLabel(signal)}
          </span>
        )}
      </div>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-base font-semibold">{formatPrice(price)}</div>
          <div
            className={`text-xs ${changePct > 0 ? 'text-emerald-400' : changePct < 0 ? 'text-red-400' : 'text-gray-300'}`}
          >
            {formatPercent(changePct)}
          </div>
        </div>
        <div className="flex flex-col items-end text-[10px] text-gray-400">
          <span>{stock.sector}</span>
          {stock.volume != null && <span>Vol {formatNumber(stock.volume)}</span>}
        </div>
      </div>
    </button>
  );
};

const StockCard = React.memo(StockCardComponent);

export default StockCard;
