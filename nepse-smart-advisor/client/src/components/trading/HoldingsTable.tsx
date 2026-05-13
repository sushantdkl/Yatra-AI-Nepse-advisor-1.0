import React from 'react';
import { Link } from 'react-router-dom';
import { PortfolioHolding } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import MiniSparkline from '../charts/MiniSparkline';

interface Props {
  holdings: PortfolioHolding[];
  onTrade?: (symbol: string, side: 'BUY' | 'SELL') => void;
}

const HoldingsTable: React.FC<Props> = ({ holdings, onTrade }) => {
  if (!holdings.length) {
    return (
      <div className="bg-[#050816] border border-white/10 rounded-xl p-6 text-center text-xs text-slate-400">
        No holdings yet. Your virtual portfolio will appear here after your first buy order.
      </div>
    );
  }

  return (
    <>
    <div className="grid gap-3 md:hidden">
      {holdings.map((holding) => {
        const pnlClass = holding.unrealizedProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300';
        return (
          <article key={holding.symbol} className="rounded-xl border border-white/10 bg-[#050816] p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link to={`/stocks/${holding.symbol}`} className="font-semibold text-slate-100 hover:text-accent">
                  {holding.symbol}
                </Link>
                <p className="text-[11px] text-slate-500">{holding.quantity} shares</p>
              </div>
              <MarketSourceBadge source={holding.priceSource} lastUpdated={holding.kathmanduTime} />
            </div>
            <MiniSparkline
              values={[holding.averageBuyPrice, holding.currentPrice].filter((value) => value > 0)}
              positive={holding.currentPrice >= holding.averageBuyPrice}
            />
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <Info label="Avg Buy" value={formatCurrency(holding.averageBuyPrice)} />
              <Info label="Current" value={formatCurrency(holding.currentPrice)} />
              <Info label="Value" value={formatCurrency(holding.marketValue)} />
              <Info label="Unrealized" value={`${formatCurrency(holding.unrealizedProfitLoss)} (${formatPercent(holding.unrealizedProfitLossPercent)})`} className={pnlClass} />
            </div>
            {onTrade && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => onTrade(holding.symbol, 'BUY')} className="min-h-10 rounded-lg border border-emerald-400/40 text-xs text-emerald-300">
                  Buy
                </button>
                <button onClick={() => onTrade(holding.symbol, 'SELL')} className="min-h-10 rounded-lg border border-red-400/40 text-xs text-red-300">
                  Sell
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
    <div className="hidden overflow-x-auto bg-[#050816] border border-white/10 rounded-xl md:block">
      <table className="min-w-full text-xs">
        <thead className="bg-white/5 text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Symbol</th>
            <th className="px-3 py-2 text-right font-medium">Qty</th>
            <th className="px-3 py-2 text-right font-medium">Avg Buy</th>
            <th className="px-3 py-2 text-right font-medium">Current</th>
            <th className="px-3 py-2 text-right font-medium">Value</th>
            <th className="px-3 py-2 text-right font-medium">Unrealized</th>
            <th className="px-3 py-2 text-center font-medium">Source</th>
            {onTrade && <th className="px-3 py-2 text-right font-medium">Trade</th>}
          </tr>
        </thead>
        <tbody>
          {holdings.map((holding) => {
            const pnlClass = holding.unrealizedProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300';
            return (
              <tr key={holding.symbol} className="border-t border-white/5">
                <td className="px-3 py-2 font-semibold text-slate-100">
                  <Link to={`/stocks/${holding.symbol}`} className="hover:text-accent focus:outline-none focus:ring-2 focus:ring-accent">
                    {holding.symbol}
                  </Link>
                  <MiniSparkline
                    values={[holding.averageBuyPrice, holding.currentPrice].filter((value) => value > 0)}
                    positive={holding.currentPrice >= holding.averageBuyPrice}
                    height={28}
                  />
                </td>
                <td className="px-3 py-2 text-right">{holding.quantity}</td>
                <td className="px-3 py-2 text-right">{formatCurrency(holding.averageBuyPrice)}</td>
                <td className="px-3 py-2 text-right">{formatCurrency(holding.currentPrice)}</td>
                <td className="px-3 py-2 text-right">{formatCurrency(holding.marketValue)}</td>
                <td className={`px-3 py-2 text-right ${pnlClass}`}>
                  {formatCurrency(holding.unrealizedProfitLoss)} ({formatPercent(holding.unrealizedProfitLossPercent)})
                </td>
                <td className="px-3 py-2 text-center">
                  <MarketSourceBadge source={holding.priceSource} lastUpdated={holding.kathmanduTime} />
                </td>
                {onTrade && (
                  <td className="px-3 py-2 text-right space-x-1">
                    <button
                      onClick={() => onTrade(holding.symbol, 'BUY')}
                      className="px-2 py-1 rounded border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/10"
                    >
                      Buy
                    </button>
                    <button
                      onClick={() => onTrade(holding.symbol, 'SELL')}
                      className="px-2 py-1 rounded border border-red-400/40 text-red-300 hover:bg-red-500/10"
                    >
                      Sell
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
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

export default HoldingsTable;
