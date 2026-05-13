import React from 'react';
import { Banknote, LineChart, WalletCards } from 'lucide-react';
import { PortfolioSummary } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';

interface Props {
  portfolio: PortfolioSummary | null;
}

const PortfolioSummaryCard: React.FC<Props> = ({ portfolio }) => {
  if (!portfolio) {
    return <div className="h-28 rounded-xl bg-white/5 animate-pulse" />;
  }

  const pnlClass = portfolio.totalProfitLoss >= 0 ? 'text-emerald-300' : 'text-red-300';

  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="bg-[#050816] border border-white/10 rounded-xl p-3">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Virtual Balance</span>
          <WalletCards className="w-4 h-4 text-sky-300" />
        </div>
        <p className="mt-2 text-lg font-semibold text-slate-50">{formatCurrency(portfolio.balance)}</p>
        <p className="text-[11px] text-slate-500">Available NPR cash</p>
      </div>
      <div className="bg-[#050816] border border-white/10 rounded-xl p-3">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Total Value</span>
          <Banknote className="w-4 h-4 text-emerald-300" />
        </div>
        <p className="mt-2 text-lg font-semibold text-slate-50">{formatCurrency(portfolio.totalValue)}</p>
        <p className="text-[11px] text-slate-500">Cash plus holdings</p>
      </div>
      <div className="bg-[#050816] border border-white/10 rounded-xl p-3">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Total P/L</span>
          <LineChart className="w-4 h-4 text-amber-300" />
        </div>
        <p className={`mt-2 text-lg font-semibold ${pnlClass}`}>
          {formatCurrency(portfolio.totalProfitLoss)}
        </p>
        <p className={`text-[11px] ${pnlClass}`}>{formatPercent(portfolio.totalProfitLossPercent)}</p>
      </div>
    </section>
  );
};

export default PortfolioSummaryCard;
