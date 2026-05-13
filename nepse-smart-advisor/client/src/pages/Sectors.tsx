import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { sectorAPI } from '../services/api';
import { useMarket } from '../context/MarketContext';
import { Sector, Stock } from '../types';
import { formatNumber, formatPercent } from '../utils/formatters';
import StockCard from '../components/stocks/StockCard';
import { Banknote, Bolt, ShieldHalf, Factory, Building2, LineChart } from 'lucide-react';
import StateCard from '../components/ui/StateCard';

interface SectorSummary {
  name: string;
  count: number;
}

const iconForSector = (name: string) => {
  if (name === 'Banking') return Banknote;
  if (name === 'Hydropower') return Bolt;
  if (name === 'Insurance') return ShieldHalf;
  if (name === 'Manufacturing') return Factory;
  if (name === 'Finance' || name === 'Microfinance') return Building2;
  return LineChart;
};

const SectorsPage: React.FC = () => {
  const { stocks, marketOverview } = useMarket();
  const [summaries, setSummaries] = useState<SectorSummary[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await sectorAPI.getAll();
        setSummaries(
          data.map((s: any) => ({
            name: (s.name || s._id || s.sector || 'Other') as string,
            count: Number(s.stockCount || s.count || 0),
          }))
        );
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Unable to load sectors');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const bySector = useMemo(() => {
    const map = new Map<string, Stock[]>();
    for (const s of stocks) {
      const key = (s.sector || '').toString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [stocks]);

  const sectorPerformance = (sector: string) => {
    const list = bySector.get(sector) || [];
    if (!list.length || !marketOverview) return 0;
    const sample = list[0];
    return sample.percentChange ?? 0;
  };

  const topStockInSector = (sector: string): Stock | undefined => {
    const list = bySector.get(sector) || [];
    if (!list.length) return undefined;
    return [...list].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))[0];
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Sectors</h1>
        <p className="text-xs text-gray-400 mt-1 max-w-2xl">
          Compare performance across NEPSE sectors and drill into the strongest names in each bucket.
        </p>
      </div>

      {error && <StateCard tone="error" title="Sectors unavailable" message={error} />}
      {loading && <div className="h-48 rounded-xl bg-white/5 animate-pulse" />}
      {!loading && summaries.length === 0 && !error && (
        <StateCard title="No sectors found" message="Yatra has not received sector data yet." />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
        {summaries.map((s) => {
          const Icon = iconForSector(s.name);
          const perf = sectorPerformance(s.name);
          const top = topStockInSector(s.name);
          return (
            <div
              key={s.name}
              className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-white/5 border border-white/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-[11px] text-gray-400">{s.count} listed stocks</div>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="text-gray-400">Today</div>
                  <div
                    className={
                      perf > 0
                        ? 'text-emerald-400'
                        : perf < 0
                        ? 'text-red-400'
                        : 'text-gray-300'
                    }
                  >
                    {formatPercent(perf)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-gray-400">
                <span>Top stock</span>
                <span className="text-gray-200 font-medium">
                  {top ? (
                    <Link to={`/stocks/${top.symbol}`} className="hover:text-accent">
                      {top.symbol}
                    </Link>
                  ) : (
                    '-'
                  )}
                </span>
              </div>

              <button
                onClick={() => setExpanded((prev) => (prev === s.name ? null : s.name))}
                className="w-full mt-1 text-[11px] text-accent hover:underline text-left"
              >
                {expanded === s.name ? 'Hide sector stocks' : 'View sector stocks'}
              </button>

              {expanded === s.name && (
                <div className="mt-2 border-t border-white/10 pt-2 max-h-72 overflow-y-auto space-y-2 text-xs">
                  {(bySector.get(s.name) || []).map((st) => (
                    <StockCard
                      key={st.symbol}
                      stock={st}
                      recommendation={undefined}
                    />
                  ))}
                  {!bySector.get(s.name)?.length && (
                    <div className="text-[11px] text-gray-500">
                      No detailed stock data available for this sector yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SectorsPage;
