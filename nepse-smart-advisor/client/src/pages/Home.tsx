import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useMarket } from '../context/MarketContext';
import MarketOverview from '../components/dashboard/MarketOverview';
import RecommendationFeed from '../components/dashboard/RecommendationFeed';
import { formatPercent } from '../utils/formatters';

const Home: React.FC = () => {
  const { marketOverview, stocks } = useMarket();

  const tickerItems = useMemo(() => {
    if (!marketOverview) return [] as { symbol: string; change: number }[];
    const gainers = marketOverview.topGainers.slice(0, 4).map((s) => ({
      symbol: s.symbol,
      change: s.percentChange ?? 0,
    }));
    const losers = marketOverview.topLosers.slice(0, 4).map((s) => ({
      symbol: s.symbol,
      change: s.percentChange ?? 0,
    }));
    return [...gainers, ...losers];
  }, [marketOverview]);

  const sample = useMemo(() => stocks[0], [stocks]);

  return (
    <div className="space-y-8">
      {/* Live ticker strip */}
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#020617] text-xs">
        <div className="absolute inset-y-0 left-0 px-3 flex items-center bg-[#020617] border-r border-white/10 z-10 text-gray-400">
          Live ticker
        </div>
        <div className="pl-28 py-2 whitespace-nowrap animate-[scroll_40s_linear_infinite]">
          {tickerItems.map((t, idx) => (
            <span key={`${t.symbol}-${idx}`} className="inline-flex items-center mr-8">
              <span className="font-semibold mr-1">{t.symbol}</span>
              <span
                className={
                  t.change > 0
                    ? 'text-emerald-400'
                    : t.change < 0
                    ? 'text-red-400'
                    : 'text-gray-300'
                }
              >
                {formatPercent(t.change)}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Hero */}
      <section className="grid md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold leading-tight">
            Yatra — NEPSE AI Advisor, charting your journey
          </h1>
          <p className="text-sm text-gray-300 max-w-xl">
            Yatra ingests NEPSE floorsheets, prices and fundamentals to surface explainable BUY/SELL signals on Nepali
            equities – in real-time.
          </p>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link
              to="/recommendations"
              className="px-4 py-2 rounded-lg bg-accent hover:bg-blue-500 font-medium"
            >
              View Recommendations
            </Link>
            <Link
              to="/stocks"
              className="px-4 py-2 rounded-lg border border-white/20 hover:border-accent"
            >
              Browse Stocks
            </Link>
          </div>
        </div>
        <div className="space-y-4">
          <MarketOverview />
          <RecommendationFeed />
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-4 text-sm">
        <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-1">
          <h3 className="font-semibold">Real-time data</h3>
          <p className="text-gray-400 text-xs">
            Tick-level floorsheet and price updates so signals stay in sync with the market.
          </p>
        </div>
        <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-1">
          <h3 className="font-semibold">AI recommendations</h3>
          <p className="text-gray-400 text-xs">
            Blends technicals, fundamentals and institutional flows into a single confidence score.
          </p>
        </div>
        <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-1">
          <h3 className="font-semibold">Institutional alerts</h3>
          <p className="text-gray-400 text-xs">
            Get early hints when big brokers start accumulating or distributing shares.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
        <h2 className="text-sm font-semibold">How it works</h2>
        <div className="grid md:grid-cols-4 gap-3">
          <div className="space-y-1">
            <div className="text-accent font-semibold">1. Ingest</div>
            <p className="text-gray-400">
              Stream NEPSE floorsheets, price history and company fundamentals into a unified data model.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-accent font-semibold">2. Analyse</div>
            <p className="text-gray-400">
              Run technical screens, factor-based fundamental scoring and institutional flow detection.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-accent font-semibold">3. Score</div>
            <p className="text-gray-400">
              Combine signals into a 0–100 confidence score for each stock and direction.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-accent font-semibold">4. Alert</div>
            <p className="text-gray-400">
              Surface the strongest ideas on your dashboard, watchlist and email alerts.
            </p>
          </div>
        </div>
      </section>

      {/* Sample recommendation preview */}
      {sample && (
        <section className="grid md:grid-cols-3 gap-4 items-stretch text-xs">
          <div className="md:col-span-2 bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm font-semibold">Sample recommendation</div>
                <div className="text-[11px] text-gray-400">
                  Preview of how a detailed stock view looks.
                </div>
              </div>
              <Link
                to="/dashboard"
                className="px-3 py-1.5 rounded-full border border-accent text-accent text-[11px] hover:bg-accent/10"
              >
                Open dashboard
              </Link>
            </div>
            <div className="mt-2 text-[11px] text-gray-300">
              {sample.symbol} · {sample.name}
            </div>
          </div>
          <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 text-[11px] text-gray-400 flex flex-col justify-between">
            <div>
              <div className="font-semibold mb-1">Data sources</div>
              <p>
                NEPSE daily floorsheets, company disclosures and public market prices.
              </p>
            </div>
            <div className="mt-3 text-[10px] text-gray-500">
              NEPSE Smart Advisor is an educational tool only and not investment advice.
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
