import React, { useMemo } from 'react';
import { useMarket } from '../../context/MarketContext';
import { formatNumber, formatCrore, formatPercent } from '../../utils/formatters';
import { TrendingUp, Activity, ArrowUpRight, ArrowDownRight, Banknote, BarChart3 } from 'lucide-react';

const MarketOverview: React.FC = () => {
  const { marketOverview, loading } = useMarket();

  const overview = marketOverview;

  const stats = useMemo(
  () => {
    if (!overview) return null;

    const nepseIndex = Number((overview as any).nepseIndex ?? 0);
    const indexChange = Number((overview as any).indexChange ?? 0);
    const indexChangePercent = Number((overview as any).indexChangePercent ?? 0);
    const totalVolume = Number((overview as any).totalVolume ?? 0);
    const totalTurnover = Number((overview as any).totalTurnover ?? 0);
    const advancers = Number((overview as any).advancers ?? 0);
    const decliners = Number((overview as any).decliners ?? 0);
    const mostActive = Array.isArray((overview as any).mostActive) ? (overview as any).mostActive : [];

    const indexChangeColor =
    indexChange > 0 ? 'text-emerald-400' : indexChange < 0 ? 'text-red-400' : 'text-gray-200';

    return [
    {
      key: 'index',
      label: 'NEPSE Index',
      icon: <TrendingUp className="w-4 h-4 text-sky-300" />,
      primary: nepseIndex.toFixed(2),
      secondary: `${formatPercent(indexChangePercent)} (${indexChange.toFixed(2)})`,
      secondaryClass: indexChangeColor,
    },
    {
      key: 'volume',
      label: 'Total Volume',
      icon: <Activity className="w-4 h-4 text-emerald-300" />,
      primary: formatNumber(totalVolume),
      secondary: 'Shares traded',
      secondaryClass: 'text-slate-400',
    },
    {
      key: 'turnover',
      label: 'Total Turnover',
      icon: <Banknote className="w-4 h-4 text-amber-300" />,
      primary: formatCrore(totalTurnover),
      secondary: 'In NPR crores',
      secondaryClass: 'text-slate-400',
    },
    {
      key: 'advancers',
      label: 'Advancers',
      icon: <ArrowUpRight className="w-4 h-4 text-emerald-400" />,
      primary: advancers.toString(),
      secondary: 'Stocks up today',
      secondaryClass: 'text-emerald-400',
    },
    {
      key: 'decliners',
      label: 'Decliners',
      icon: <ArrowDownRight className="w-4 h-4 text-red-400" />,
      primary: decliners.toString(),
      secondary: 'Stocks down today',
      secondaryClass: 'text-red-400',
    },
    {
      key: 'transactions',
      label: 'Transactions',
      icon: <BarChart3 className="w-4 h-4 text-purple-300" />,
      primary: formatNumber((overview as any).totalTransactions ?? mostActive.length * 1000),
      secondary: 'Estimated trades',
      secondaryClass: 'text-slate-400',
    },
    ];
  },
  [overview]
  );

  if (loading || !overview || !stats) {
    return <div className="h-24 md:h-28 bg-white/5 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-semibold text-slate-100">Market Overview</h1>
          <p className="text-[11px] text-slate-400">Live snapshot of NEPSE performance today</p>
        </div>
        <div
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5 shadow-sm ${
            overview.isMarketOpen
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
          {overview.isMarketOpen ? 'MARKET OPEN' : 'MARKET CLOSED'}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="relative overflow-hidden bg-[#050816] border border-white/10 rounded-xl px-3 py-2.5 flex flex-col gap-1.5 transition-colors duration-300 hover:border-sky-500/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wide text-slate-400">{stat.label}</span>
              <div className="p-1.5 rounded-lg bg-white/5">{stat.icon}</div>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg md:text-xl font-semibold text-slate-50 transition-transform duration-300 will-change-transform">
                {stat.primary}
              </span>
            </div>
            <span className={`text-[11px] ${stat.secondaryClass}`}>{stat.secondary}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MarketOverview;
