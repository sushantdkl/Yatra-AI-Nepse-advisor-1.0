import React from 'react';
import { Link } from 'react-router-dom';
import { Trade } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';

const TradeHistoryTable: React.FC<{ trades: Trade[] }> = ({ trades }) => {
  if (!trades.length) {
    return (
      <div className="bg-[#050816] border border-white/10 rounded-xl p-6 text-center text-xs text-slate-400">
        No trades yet.
      </div>
    );
  }

  return (
    <>
    <div className="grid gap-3 md:hidden">
      {trades.map((trade) => (
        <article key={trade._id} className="rounded-xl border border-white/10 bg-[#050816] p-3 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Link to={`/stocks/${trade.symbol}`} className="font-semibold text-slate-100 hover:text-accent">
                {trade.symbol}
              </Link>
              <p className="text-[11px] text-slate-500">{trade.kathmanduTime || formatDate(trade.createdAt)}</p>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                trade.side === 'BUY'
                  ? 'bg-emerald-500/10 text-emerald-300'
                  : 'bg-red-500/10 text-red-300'
              }`}
            >
              {trade.side}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Info label="Qty" value={String(trade.quantity)} />
            <Info label="Price" value={formatCurrency(trade.price)} />
            <Info label="Amount" value={formatCurrency(trade.grossAmount)} />
            <Info
              label="Realized P/L"
              value={formatCurrency(trade.realizedProfitLoss)}
              className={trade.realizedProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300'}
            />
          </div>
          <div className="mt-3">
            <MarketSourceBadge source={trade.priceSource} />
          </div>
        </article>
      ))}
    </div>
    <div className="hidden overflow-x-auto bg-[#050816] border border-white/10 rounded-xl md:block">
      <table className="min-w-full text-xs">
        <thead className="bg-white/5 text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Date</th>
            <th className="px-3 py-2 text-left font-medium">Symbol</th>
            <th className="px-3 py-2 text-center font-medium">Side</th>
            <th className="px-3 py-2 text-right font-medium">Qty</th>
            <th className="px-3 py-2 text-right font-medium">Price</th>
            <th className="px-3 py-2 text-right font-medium">Amount</th>
            <th className="px-3 py-2 text-right font-medium">Realized P/L</th>
            <th className="px-3 py-2 text-center font-medium">Source</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr key={trade._id} className="border-t border-white/5">
              <td className="px-3 py-2 text-slate-400">{trade.kathmanduTime || formatDate(trade.createdAt)}</td>
              <td className="px-3 py-2 font-semibold text-slate-100">
                <Link to={`/stocks/${trade.symbol}`} className="hover:text-accent focus:outline-none focus:ring-2 focus:ring-accent">
                  {trade.symbol}
                </Link>
              </td>
              <td className="px-3 py-2 text-center">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    trade.side === 'BUY'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-red-500/10 text-red-300'
                  }`}
                >
                  {trade.side}
                </span>
              </td>
              <td className="px-3 py-2 text-right">{trade.quantity}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(trade.price)}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(trade.grossAmount)}</td>
              <td
                className={`px-3 py-2 text-right ${
                  trade.realizedProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {formatCurrency(trade.realizedProfitLoss)}
              </td>
              <td className="px-3 py-2 text-center">
                <MarketSourceBadge source={trade.priceSource} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
};

const Info: React.FC<{ label: string; value: string; className?: string }> = ({ label, value, className }) => (
  <div className="rounded-lg bg-slate-950/60 p-2">
    <p className="text-[10px] text-slate-500">{label}</p>
    <p className={`mt-1 font-semibold ${className || 'text-slate-100'}`}>{value}</p>
  </div>
);

export default TradeHistoryTable;
