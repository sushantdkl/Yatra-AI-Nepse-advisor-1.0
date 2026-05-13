import React from 'react';
import { Trophy } from 'lucide-react';
import { LeaderboardRow } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';

const LeaderboardTable: React.FC<{ rows: LeaderboardRow[] }> = ({ rows }) => {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#050816] p-6 text-center text-xs text-slate-400">
        No leaderboard entries yet.
      </div>
    );
  }

  return (
    <>
    <div className="grid gap-3 md:hidden">
      {rows.map((row) => (
        <article key={row.userId} className="rounded-xl border border-white/10 bg-[#050816] p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-100">
              {row.rank <= 3 && <Trophy className="h-4 w-4 text-amber-300" />}#{row.rank} {row.displayName}
            </span>
            <span className={row.totalProfitLoss >= 0 ? 'text-sm font-semibold text-emerald-300' : 'text-sm font-semibold text-red-300'}>
              {formatPercent(row.totalProfitLossPercent)}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-950/60 p-2">
              <p className="text-[10px] text-slate-500">Portfolio Value</p>
              <p className="font-semibold text-slate-100">{formatCurrency(row.totalValue)}</p>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-2">
              <p className="text-[10px] text-slate-500">Profit/Loss</p>
              <p className={row.totalProfitLoss >= 0 ? 'font-semibold text-emerald-300' : 'font-semibold text-red-300'}>
                {formatCurrency(row.totalProfitLoss)}
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
    <div className="hidden overflow-x-auto rounded-xl border border-white/10 bg-[#050816] md:block">
      <table className="min-w-full text-xs">
        <thead className="bg-white/5 text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Rank</th>
            <th className="px-3 py-2 text-left font-medium">Trader</th>
            <th className="px-3 py-2 text-right font-medium">Total Value</th>
            <th className="px-3 py-2 text-right font-medium">Return</th>
            <th className="px-3 py-2 text-right font-medium">Trades</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.userId} className="border-t border-white/5">
              <td className="px-3 py-2">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-100">
                  {row.rank <= 3 && <Trophy className="h-3.5 w-3.5 text-amber-300" />}#{row.rank}
                </span>
              </td>
              <td className="px-3 py-2 text-slate-100">{row.displayName}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(row.totalValue)}</td>
              <td
                className={`px-3 py-2 text-right ${
                  row.totalProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {formatCurrency(row.totalProfitLoss)} ({formatPercent(row.totalProfitLossPercent)})
              </td>
              <td className="px-3 py-2 text-right">{row.tradeCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
};

export default LeaderboardTable;
