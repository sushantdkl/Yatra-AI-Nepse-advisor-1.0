import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMarket } from '../../context/MarketContext';
import { formatPrice, formatDate, getSignalColor, getSignalLabel } from '../../utils/formatters';
import { Recommendation } from '../../types';
import { Sparkles, Filter } from 'lucide-react';

type FilterTab = 'ALL' | 'BUY' | 'SELL' | 'INSTITUTIONAL';
type SortMode = 'CONFIDENCE' | 'SECTOR';

interface Props {
  sectorFilter?: string;
}

const filterTabs: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'BUY', label: 'Buy Signals' },
  { key: 'SELL', label: 'Sell Signals' },
  { key: 'INSTITUTIONAL', label: 'Institutional' },
];

const RecommendationFeed: React.FC<Props> = ({ sectorFilter }) => {
  const { recommendations, loading } = useMarket();
  const navigate = useNavigate();

  const [tab, setTab] = useState<FilterTab>('ALL');
  const [sort, setSort] = useState<SortMode>('CONFIDENCE');

  const today = new Date().toDateString();

  const filtered = useMemo(() => {
    let list: Recommendation[] = [...recommendations];

    if (sectorFilter && sectorFilter !== 'All') {
      list = list.filter((r) => r.sector === sectorFilter);
    }

    if (tab === 'BUY') {
      list = list.filter((r) => r.signal === 'STRONG_BUY' || r.signal === 'BUY');
    } else if (tab === 'SELL') {
      list = list.filter((r) => r.signal === 'SELL' || r.signal === 'STRONG_SELL');
    } else if (tab === 'INSTITUTIONAL') {
      list = list.filter((r) => r.institutionalActivity);
    }

    list.sort((a, b) => {
      if (sort === 'SECTOR') {
        return String(a.sector).localeCompare(String(b.sector));
      }
      return b.confidenceScore - a.confidenceScore;
    });

    return list;
  }, [recommendations, sectorFilter, tab, sort]);

  if (loading) {
    return <div className="h-64 bg-white/5 rounded-xl animate-pulse" />;
  }

  return (
    <div className="bg-[#0B1520] border border-white/10 rounded-xl p-3 md:p-4 flex flex-col gap-3 max-h-[420px]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <div>
            <div className="text-xs font-semibold text-slate-100">Today's Recommendations</div>
            <div className="text-[10px] text-slate-400">AI signals updated in real-time</div>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-slate-400">
          <Filter className="w-3 h-3" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            className="bg-transparent border border-white/10 rounded-full px-2 py-0.5 focus:outline-none focus:border-sky-500"
          >
            <option value="CONFIDENCE">Confidence</option>
            <option value="SECTOR">Sector</option>
          </select>
        </div>
      </div>

      <div className="flex gap-1 text-[11px] border-b border-white/5 pb-2 overflow-x-auto">
        {filterTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-2.5 py-0.5 rounded-full whitespace-nowrap border transition-colors ${
              tab === t.key
                ? 'border-sky-500 bg-sky-500/10 text-sky-300'
                : 'border-white/10 text-slate-300 hover:border-sky-500/60'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-2 overflow-y-auto pr-1 custom-scrollbar flex-1">
        {filtered.map((rec) => {
          const generatedDate = new Date(rec.generatedAt);
          const isNew = generatedDate.toDateString() === today;

          return (
            <button
              key={rec._id || rec.symbol}
              onClick={() => navigate(`/stocks/${rec.symbol}`)}
              className="w-full text-left flex items-center justify-between gap-3 text-[11px] border-b border-white/5 last:border-0 pb-2 last:pb-0 hover:bg-white/5 rounded-lg px-1"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-100">{rec.symbol}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-800/80 text-[10px] text-slate-200 max-w-[90px] truncate">
                    {rec.sector}
                  </span>
                  {rec.institutionalActivity && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[9px] font-semibold border border-amber-400/40">
                      Insti
                    </span>
                  )}
                  {isNew && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[9px] font-semibold border border-emerald-400/40">
                      New
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <span>{formatPrice(rec.currentPrice)}</span>
                  <span>•</span>
                  <span>Target {formatPrice(rec.targetPrice)}</span>
                  <span>•</span>
                  <span>{formatDate(rec.generatedAt)}</span>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-1 max-w-[180px]">
                <div className="flex justify-between text-[9px] text-slate-400">
                  <span>Confidence</span>
                  <span>{rec.confidenceScore.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-500 ease-out"
                    style={{ width: `${rec.confidenceScore}%` }}
                  />
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${getSignalColor(
                  rec.signal
                )}`}
              >
                {getSignalLabel(rec.signal)}
              </span>
            </button>
          );
        })}

        {!filtered.length && (
          <div className="text-[11px] text-slate-500 py-4 text-center">No recommendations match the current filters.</div>
        )}
      </div>
    </div>
  );
};

export default RecommendationFeed;
