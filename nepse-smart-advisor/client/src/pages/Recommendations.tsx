import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMarket } from '../context/MarketContext';
import { Recommendation, Sector, Signal } from '../types';
import { formatPrice, formatPercent, getSignalColor, getSignalLabel } from '../utils/formatters';
import MiniSparkline from '../components/charts/MiniSparkline';

type SortBy = 'CONFIDENCE' | 'SECTOR' | 'NEWEST';

const ALL_SECTORS: (Sector | 'All')[] = [
  'All',
  'Banking',
  'Hydropower',
  'Insurance',
  'Commercial Bank',
  'Life Insurance',
  'Non-Life Insurance',
  'Finance',
  'Microfinance',
  'Manufacturing',
  'Others',
];

interface RecommendationCardProps {
  rec: Recommendation;
  isTopPick: boolean;
  onClick: () => void;
}

const RecommendationCard: React.FC<RecommendationCardProps> = React.memo(({ rec, isTopPick, onClick }) => {
  const riskScore = rec.riskScore ?? Math.max(0, 100 - rec.confidenceScore);
  const technicalScore = rec.technicalScore ?? 50;
  const fundamentalScore = rec.fundamentalScore ?? 50;
  const currentPrice = rec.currentPrice ?? 0;
  const targetPrice = rec.targetPrice ?? currentPrice;

  return (
    <button
      onClick={onClick}
      className={`text-left bg-[#050B12] rounded-xl border p-3 space-y-2 hover:border-accent/70 transition-colors ${
        isTopPick ? 'border-amber-400/80 shadow-[0_0_0_1px_rgba(251,191,36,0.3)]' : 'border-white/10'
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">{rec.symbol}</span>
            {isTopPick && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                Top Pick
              </span>
            )}
          </div>
          <div className="text-[11px] text-gray-400 line-clamp-1">{rec.sector}</div>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSignalColor(rec.signal)}`}>
          {getSignalLabel(rec.signal)}
        </span>
      </div>

      <div className="flex justify-between text-[11px] text-gray-300">
        <span>Current: {formatPrice(currentPrice)}</span>
        <span>Target: {formatPrice(targetPrice)}</span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-gray-400">
          <span>Confidence</span>
          <span>{rec.confidenceScore.toFixed(0)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div className="h-full bg-accent" style={{ width: `${Math.min(100, rec.confidenceScore)}%` }} />
        </div>
      </div>

      <div className="flex justify-between text-[11px] text-gray-400">
        <span>
          Tech {technicalScore.toFixed(0)} / Fund {fundamentalScore.toFixed(0)}
        </span>
        {rec.institutionalActivity && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] border border-emerald-400/40">
            Institutional
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-gray-400">
          <span>Risk score</span>
          <span>{riskScore.toFixed(0)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, riskScore)}%` }} />
        </div>
      </div>

      <MiniSparkline
        values={[currentPrice, (currentPrice + targetPrice) / 2, targetPrice].filter((value) => value > 0)}
        positive={targetPrice >= currentPrice}
        height={44}
      />

      <p className="text-[11px] text-gray-300 line-clamp-3">
        <span className="text-slate-400">Explanation: </span>
        {rec.reasoning || rec.insightTitle || 'Yatra generated this local educational insight from current market data.'}
      </p>
    </button>
  );
});

const RecommendationsPage: React.FC = () => {
  const { recommendations, loading } = useMarket();
  const navigate = useNavigate();

  const [signal, setSignal] = useState<Signal | 'ALL'>('ALL');
  const [sector, setSector] = useState<'All' | Sector>('All');
  const [minConfidence, setMinConfidence] = useState(60);
  const [sortBy, setSortBy] = useState<SortBy>('CONFIDENCE');

  const filtered = useMemo(() => {
    let recs = recommendations;
    if (signal !== 'ALL') {
      recs = recs.filter((r) => r.signal === signal);
    }
    if (sector !== 'All') {
      recs = recs.filter((r) => r.sector === sector);
    }
    recs = recs.filter((r) => r.confidenceScore >= minConfidence);

    const sorted = [...recs];
    if (sortBy === 'CONFIDENCE') {
      sorted.sort((a, b) => b.confidenceScore - a.confidenceScore);
    } else if (sortBy === 'SECTOR') {
      sorted.sort((a, b) => a.sector.toString().localeCompare(b.sector.toString()));
    } else if (sortBy === 'NEWEST') {
      sorted.sort((a, b) => +new Date(b.generatedAt) - +new Date(a.generatedAt));
    }
    return sorted;
  }, [recommendations, signal, sector, minConfidence, sortBy]);

  const topFiveIds = new Set(
    [...filtered]
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 5)
      .map((r) => r._id)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold">Recommendations</h1>
        <p className="text-xs text-gray-400 mt-1 max-w-2xl">
          Signals combine technical indicators, fundamental strength and inferred institutional flows. Use them as a
          decision aid alongside your own research and risk profile. Educational only, not financial advice.
        </p>
      </div>

      <div className="flex flex-col gap-3 text-xs bg-[#050B12] border border-white/10 rounded-xl p-3">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex flex-wrap gap-1">
            {(['ALL', 'STRONG_BUY', 'BUY', 'HOLD', 'WATCH', 'SELL', 'STRONG_SELL'] as (Signal | 'ALL')[]).map((s) => (
              <button
                key={s}
                onClick={() => setSignal(s)}
                className={`px-3 py-1 rounded-full border text-[11px] transition-colors ${
                  signal === s
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-white/10 text-gray-200 hover:border-accent/70'
                }`}
              >
                {s === 'ALL' ? 'All signals' : getSignalLabel(s)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Sector</span>
            <select
              className="bg-[#020617] border border-white/10 rounded px-2 py-1 text-xs"
              value={sector}
              onChange={(e) => setSector(e.target.value as any)}
            >
              {ALL_SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-gray-400">Min confidence</span>
            <input
              type="range"
              min={0}
              max={100}
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
            />
            <span className="w-10 text-right text-gray-200">{minConfidence}%</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-gray-400">Sort by</span>
            <select
              className="bg-[#020617] border border-white/10 rounded px-2 py-1 text-xs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
            >
              <option value="CONFIDENCE">Confidence</option>
              <option value="SECTOR">Sector</option>
              <option value="NEWEST">Newest first</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-40 bg-white/5 rounded-xl animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="text-xs text-gray-500 bg-[#050B12] border border-white/10 rounded-xl p-4 text-center">
          No recommendations match your filters. Try relaxing the confidence or sector filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {filtered.map((rec) => (
            <RecommendationCard
              key={rec._id}
              rec={rec}
              isTopPick={topFiveIds.has(rec._id)}
              onClick={() => navigate(`/stocks/${rec.symbol}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RecommendationsPage;
