import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarket } from '../context/MarketContext';
import { LeaderboardRow, NewsItem, PortfolioSummary, Recommendation, Stock } from '../types';
import MarketOverview from '../components/dashboard/MarketOverview';
import PortfolioSummaryCard from '../components/trading/PortfolioSummaryCard';
import MarketSourceBadge from '../components/ui/MarketSourceBadge';
import { leaderboardAPI, nepseAPI, newsAPI, portfolioAPI } from '../services/api';
import MiniSparkline from '../components/charts/MiniSparkline';

type TabId = 'watchlist' | 'fundamentals' | 'signals' | 'allocation' | 'pnl';

const TABS: { id: TabId; label: string }[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'fundamentals', label: 'Fundamentals' },
  { id: 'signals', label: 'Buy / Sell Signals' },
  { id: 'allocation', label: 'Allocation' },
  { id: 'pnl', label: 'P&L Simulator' },
];

type SliderState = Record<string, number>;
type MarketIndexRow = {
  name: string;
  value: number;
  change: number;
  changePercent: number;
  source?: string;
  provider?: string;
};

const Dashboard: React.FC = () => {
  const { stocks, recommendations, marketOverview, loading, error, nepseProvider } = useMarket();
  const [activeTab, setActiveTab] = useState<TabId>('watchlist');
  const [capital, setCapital] = useState<number>(40000);
  const [sliders, setSliders] = useState<SliderState>({});
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
  const [leaderboardPreview, setLeaderboardPreview] = useState<LeaderboardRow[]>([]);
  const [indices, setIndices] = useState<MarketIndexRow[]>([]);
  const [indexMeta, setIndexMeta] = useState<{ source?: string; provider?: string; indexSource?: string } | null>(null);
  const [newsPreview, setNewsPreview] = useState<NewsItem[]>([]);

  useEffect(() => {
    const loadV2Cards = async () => {
      try {
        const [portfolioRes, leaderboardRes, indexRes, newsRes] = await Promise.all([
          portfolioAPI.get(),
          leaderboardAPI.get({ limit: 3 }),
          nepseAPI.getIndex().catch(() => null),
          newsAPI.getAll().catch(() => null),
        ]);
        setPortfolio(portfolioRes);
        setLeaderboardPreview(leaderboardRes);
        setIndices(Array.isArray(indexRes?.data) ? indexRes.data : []);
        setIndexMeta(indexRes ? { source: indexRes.source, provider: indexRes.provider, indexSource: indexRes.meta?.indexSource } : null);
        setNewsPreview(newsRes?.items?.slice(0, 5) || []);
      } catch {
        setPortfolio(null);
        setLeaderboardPreview([]);
        setIndices([]);
        setIndexMeta(null);
        setNewsPreview([]);
      }
    };
    void loadV2Cards();
  }, []);

  // Base universe: most active or fallback to all stocks
  const focusStocks = useMemo<Stock[]>(
    () => (marketOverview?.mostActive?.length ? marketOverview.mostActive : stocks).slice(0, 8),
    [marketOverview?.mostActive, stocks]
  );

  // Join stocks with their latest recommendation (if any)
  const stockWithRec = useMemo(
    () =>
      focusStocks.map((s) => ({
        stock: s,
        rec: recommendations.find((r) => r.symbol === s.symbol) || null,
      })),
    [focusStocks, recommendations]
  );

  // Allocation: weight by confidence + fundamental score
  const allocation = useMemo(() => {
    const scored = stockWithRec.map(({ stock, rec }) => {
      const confidence = rec?.confidenceScore ?? 50;
      const fundamental = rec?.fundamentalScore ?? 50;
      const technical = rec?.technicalScore ?? 50;
      const rawScore = confidence * 0.4 + fundamental * 0.35 + technical * 0.25;
      return { stock, rec, rawScore: rawScore || 1 };
    });
    const totalScore = scored.reduce((sum, s) => sum + s.rawScore, 0) || 1;
    return scored.map((s) => ({
      ...s,
      allocationPct: (s.rawScore / totalScore) * 100,
    }));
  }, [stockWithRec]);

  // Units for allocation & PnL
  const unitsBySymbol = useMemo(() => {
    const map: Record<string, number> = {};
    allocation.forEach(({ stock, allocationPct }) => {
      const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
      if (!price) {
        map[stock.symbol] = 0;
        return;
      }
      const bucket = (capital * allocationPct) / 100;
      map[stock.symbol] = Math.floor(bucket / price);
    });
    return map;
  }, [allocation, capital]);

  const handleSliderChange = (symbol: string, value: number) => {
    setSliders((prev) => ({ ...prev, [symbol]: value }));
  };

  const formatCurrency = (value: number) => {
    if (!Number.isFinite(value)) return 'Rs 0';
    const abs = Math.abs(value);
    return `Rs ${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  const formatCurrencySigned = (value: number) => {
    if (!Number.isFinite(value)) return 'Rs 0';
    const abs = Math.abs(value);
    const sign = value >= 0 ? '+' : '-';
    return `${sign}Rs ${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  const formatPercent = (value: number) => `${value.toFixed(1)}%`;

  const pnlBySymbol = useMemo(() => {
    const map: Record<string, number> = {};
    stockWithRec.forEach(({ stock }) => {
      const units = unitsBySymbol[stock.symbol] ?? 0;
      const pct = sliders[stock.symbol] ?? 0;
      const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
      map[stock.symbol] = units * price * (pct / 100);
    });
    return map;
  }, [stockWithRec, sliders, unitsBySymbol]);

  const pnlSummary = useMemo(() => {
    let realistic = 0;
    Object.values(pnlBySymbol).forEach((v) => {
      realistic += v;
    });
    let best = 0;
    let worst = 0;
    stockWithRec.forEach(({ stock }) => {
      const units = unitsBySymbol[stock.symbol] ?? 0;
      const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
      best += units * price * 0.2; // +20%
      worst += units * price * -0.2; // -20%
    });
    return { realistic, best, worst };
  }, [pnlBySymbol, stockWithRec, unitsBySymbol]);

  const aiMarketSummary = useMemo(() => {
    if (!marketOverview) return 'Yatra is waiting for enough market data to summarize the session.';
    const indexChangePercent = marketOverview.indexChangePercent ?? 0;
    const direction =
      indexChangePercent > 0
        ? 'positive'
        : indexChangePercent < 0
        ? 'defensive'
        : 'mixed';
    const breadth =
      marketOverview.advancers >= marketOverview.decliners
        ? 'advancers are leading breadth'
        : 'decliners are pressuring breadth';
    return `Yatra reads the current session as ${direction}: ${breadth}, with ${marketOverview.topGainers?.[0]?.symbol || 'top movers'} driving the watchlist focus.`;
  }, [marketOverview]);

  if (loading && !stocks.length) {
    return (
      <div className="space-y-4">
        <MarketOverview />
        <div className="bg-[#050816] border border-white/10 rounded-xl p-6 flex items-center justify-center text-xs text-slate-400">
          Loading dashboard…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <MarketOverview />
        <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-4 text-xs text-red-200">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <MarketOverview />

      <PortfolioSummaryCard portfolio={portfolio} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <section className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-50">AI Market Summary</h2>
              <p className="mt-2 leading-relaxed text-slate-300">{aiMarketSummary}</p>
            </div>
            <MarketSourceBadge
              source={marketOverview?.source}
              provider={marketOverview?.provider || nepseProvider}
              lastUpdated={marketOverview?.kathmanduTime}
            />
          </div>
        </section>
        <section className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
          <h2 className="text-sm font-semibold text-slate-50">Top Gainers / Losers</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              {(marketOverview?.topGainers || []).slice(0, 3).map((stock) => (
                <Link key={stock.symbol} to={`/stocks/${stock.symbol}`} className="flex justify-between gap-2 text-emerald-300 hover:text-emerald-200">
                  <span>{stock.symbol}</span>
                  <span className="w-16"><MiniSparkline values={[stock.latestPrice?.open || stock.currentPrice || 0, stock.currentPrice || stock.latestPrice?.close || 0]} positive /></span>
                  <span>{(stock.percentChange || 0).toFixed(2)}%</span>
                </Link>
              ))}
            </div>
            <div className="space-y-1">
              {(marketOverview?.topLosers || []).slice(0, 3).map((stock) => (
                <Link key={stock.symbol} to={`/stocks/${stock.symbol}`} className="flex justify-between gap-2 text-red-300 hover:text-red-200">
                  <span>{stock.symbol}</span>
                  <span className="w-16"><MiniSparkline values={[stock.latestPrice?.open || stock.currentPrice || 0, stock.currentPrice || stock.latestPrice?.close || 0]} positive={false} /></span>
                  <span>{(stock.percentChange || 0).toFixed(2)}%</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
          <h2 className="text-sm font-semibold text-slate-50">Competition Ranking Preview</h2>
          <div className="mt-3 space-y-2">
            {leaderboardPreview.length ? (
              leaderboardPreview.map((row) => (
                <div key={row.userId} className="flex items-center justify-between gap-3">
                  <span className="text-slate-300">#{row.rank} {row.displayName}</span>
                  <span className={row.totalProfitLossPercent >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                    {row.totalProfitLossPercent.toFixed(2)}%
                  </span>
                </div>
              ))
            ) : (
              <p className="text-slate-500">No virtual traders ranked yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-50">Indices & Sub-Indices</h2>
            <p className="mt-1 text-[11px] text-slate-400">
              {indexMeta?.indexSource ? `Index source: ${indexMeta.indexSource.replace(/_/g, ' ')}` : 'Waiting for index data'}
            </p>
          </div>
          <MarketSourceBadge
            source={(indexMeta?.source as any) || marketOverview?.indexSource || marketOverview?.source}
            provider={indexMeta?.provider || marketOverview?.indexProvider || marketOverview?.provider || nepseProvider}
            lastUpdated={marketOverview?.kathmanduTime}
          />
        </div>
        {indices.length ? (
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            {indices.map((index) => (
              <div key={index.name} className="rounded-lg border border-white/10 bg-slate-950/50 p-3">
                <p className="truncate text-[10px] uppercase tracking-wide text-slate-500">{index.name}</p>
                <p className="mt-1 text-sm font-semibold text-slate-50">{index.value ? index.value.toFixed(2) : 'N/A'}</p>
                <p className={index.changePercent >= 0 ? 'text-[11px] text-emerald-300' : 'text-[11px] text-red-300'}>
                  {index.change >= 0 ? '+' : ''}{index.change.toFixed(2)} ({index.changePercent.toFixed(2)}%)
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-100">
            Index data is unavailable from MeroLagani right now. Stock rows and computed breadth are still available.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-50">Live Market News</h2>
            <p className="mt-1 text-[11px] text-slate-400">Latest backend-fetched public market headlines for context.</p>
          </div>
          <Link to="/news" className="rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-200 hover:border-accent hover:text-accent">
            View all
          </Link>
        </div>
        {newsPreview.length ? (
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-5">
            {newsPreview.map((item) => (
              <Link
                key={`${item.title}-${item.publishedAt}`}
                to="/news"
                className="rounded-lg border border-white/10 bg-slate-950/50 p-3 hover:border-accent/60"
              >
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{item.source}</p>
                <p className="mt-1 line-clamp-2 font-semibold text-slate-100">{item.title}</p>
                <p className="mt-2 line-clamp-2 text-[11px] text-slate-500">{item.summary}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-100">
            Live news temporarily unavailable.
          </p>
        )}
      </section>

      <div className="bg-[#050816] border border-white/10 rounded-2xl p-4 md:p-5 space-y-4">
        {/* Tabs + capital input */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] uppercase tracking-[0.16em] border transition 
                  ${
                    activeTab === tab.id
                      ? 'bg-emerald-500 text-slate-950 border-transparent shadow-[0_10px_30px_rgba(16,185,129,0.5)]'
                      : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:border-slate-500'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="uppercase tracking-[0.16em] text-slate-400">Capital (Rs)</span>
            <input
              type="number"
              className="bg-slate-900/80 border border-slate-700 rounded-full px-3 py-1 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 min-w-[120px]"
              value={capital}
              onChange={(e) => {
                const next = Number(e.target.value) || 0;
                setCapital(Math.max(0, next));
              }}
            />
          </div>
        </div>

        {/* Sections */}
        {activeTab === 'watchlist' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-200">Watchlist Overview</p>
                <p className="text-[10px] text-slate-400">LTP, daily change, volume and live signal</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] text-slate-400">
                Most active universe
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/40">
              <table className="min-w-full text-[11px]">
                <thead className="bg-slate-900/80">
                  <tr className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                    <th className="text-left px-3 py-2">Stock</th>
                    <th className="text-right px-3 py-2">LTP</th>
                    <th className="text-right px-3 py-2">Daily %</th>
                    <th className="text-right px-3 py-2">Volume</th>
                    <th className="text-right px-3 py-2">Signal</th>
                  </tr>
                </thead>
                <tbody>
                  {stockWithRec.map(({ stock, rec }) => {
                    const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
                    const pct = stock.percentChange ?? 0;
                    const vol = stock.volume ?? stock.latestPrice?.volume ?? 0;
                    const changeClass = pct >= 0 ? 'text-emerald-400' : 'text-red-400';
                    const signal = rec?.signal ?? 'HOLD';
                    const signalClass =
                        signal === 'BUY' || signal === 'STRONG_BUY'
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : signal === 'SELL' || signal === 'STRONG_SELL'
                          ? 'bg-red-500/15 border-red-400/40 text-red-300'
                          : 'bg-amber-500/15 border-amber-400/40 text-amber-200';
                    return (
                      <tr key={stock.symbol} className="border-t border-slate-800/70">
                        <td className="px-3 py-2">
                          <div className="font-mono text-[11px] text-slate-100">{stock.symbol}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{stock.name}</div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-100">{formatCurrency(price)}</td>
                        <td className={`px-3 py-2 text-right font-mono ${changeClass}`}>
                          {formatPercent(pct || 0)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-300">
                          {vol?.toLocaleString('en-IN') ?? '-'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] border ${signalClass}`}>
                            {signal.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'fundamentals' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-200">Fundamental Snapshot</p>
                <p className="text-[10px] text-slate-400">EPS, valuation multiples and qualitative score</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] text-slate-400">
                Best values in green, worst in red
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/40">
              <table className="min-w-full text-[11px]">
                <thead className="bg-slate-900/80">
                  <tr className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                    <th className="text-left px-3 py-2">Stock</th>
                    <th className="text-right px-3 py-2">EPS</th>
                    <th className="text-right px-3 py-2">P/E</th>
                    <th className="text-right px-3 py-2">Fundamental</th>
                    <th className="text-right px-3 py-2">Technical</th>
                    <th className="text-right px-3 py-2">Score / 10</th>
                  </tr>
                </thead>
                <tbody>
                  {stockWithRec.map(({ stock, rec }) => {
                    const eps = rec?.fundamentals?.eps ?? 0;
                    const pe = rec?.fundamentals?.pe ?? 0;
                    const fScore = rec?.fundamentalScore ?? 0;
                    const tScore = rec?.technicalScore ?? 0;
                    const rating = (fScore + tScore) / 20; // normalize to /10
                    return (
                      <tr key={stock.symbol} className="border-t border-slate-800/70">
                        <td className="px-3 py-2">
                          <div className="font-mono text-[11px] text-slate-100">{stock.symbol}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{stock.name}</div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-300">{eps ? eps.toFixed(1) : '-'}</td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-300">{pe ? pe.toFixed(1) : '-'}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-200">{fScore ? fScore.toFixed(1) : '-'}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-200">{tScore ? tScore.toFixed(1) : '-'}</td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-400">{rating ? rating.toFixed(1) : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'signals' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-200">Buy / Sell Signal Cards</p>
                <p className="text-[10px] text-slate-400">Entry bias, upside and thesis per stock</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] text-slate-400">
                Powered by recommendation engine
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {stockWithRec.map(({ stock, rec }) => {
                if (!rec) return null;
                const price = stock.currentPrice ?? rec.currentPrice ?? stock.latestPrice?.close ?? 0;
                const target = rec.targetPrice;
                const upside = price ? ((target - price) / price) * 100 : 0;
                const downside = 8; // simple fixed risk assumption for UI
                const signalClass =
                  rec.signal === 'BUY' || rec.signal === 'STRONG_BUY'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : rec.signal === 'SELL' || rec.signal === 'STRONG_SELL'
                    ? 'bg-red-500/15 border-red-400/40 text-red-300'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-200';
                return (
                  <article
                    key={stock.symbol}
                    className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] text-slate-100">{stock.symbol}</p>
                        <p className="text-[10px] text-slate-500">{stock.name}</p>
                      </div>
                      <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] border ${signalClass}`}>
                        {rec.signal.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <p className="text-slate-400">Entry Bias</p>
                        <p className="font-mono text-slate-100">Around {formatCurrency(price)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Target</p>
                        <p className="font-mono text-emerald-300">{formatCurrency(target)} ({formatPercent(upside || 0)})</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Confidence</p>
                        <p className="font-mono text-slate-100">{rec.confidenceScore.toFixed(1)} / 100</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Downside Risk</p>
                        <p className="font-mono text-red-300">{formatPercent(-downside)}</p>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug line-clamp-3">{rec.reasoning}</p>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'allocation' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-200">Portfolio Allocation Planner</p>
                <p className="text-[10px] text-slate-400">Position sizing per stock based on total capital</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] text-slate-400">
                Total capital: {formatCurrency(capital)}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-[11px]">
              {allocation.map(({ stock, rec, allocationPct }) => {
                const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
                const units = unitsBySymbol[stock.symbol] ?? 0;
                const allocAmount = (capital * allocationPct) / 100;
                const used = units * price;
                const buffer = allocAmount - used;
                const target = rec?.targetPrice ?? price;
                const profitT1 = units * (target - price);
                const assumedStop = price * 0.92; // 8% stop
                const maxLoss = units * (price - assumedStop);
                return (
                  <article
                    key={stock.symbol}
                    className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="font-mono text-[11px] text-slate-100">{stock.symbol}</p>
                        <p className="text-[10px] text-slate-500">{stock.name}</p>
                      </div>
                      <p className="text-[10px] text-slate-400">{allocationPct.toFixed(1)}% slice</p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        LTP: <span className="font-mono text-slate-100">{formatCurrency(price)}</span>
                      </span>
                      <span>
                        Units: <span className="font-mono text-slate-100">{units}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Allocated</span>
                      <span className="font-mono text-slate-100">{formatCurrency(allocAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Used (units × LTP)</span>
                      <span className="font-mono text-slate-100">{formatCurrency(used)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Idle / Buffer</span>
                      <span className="font-mono text-slate-100">{formatCurrency(buffer)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Profit @ Target</span>
                      <span className={`font-mono ${profitT1 >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {formatCurrencySigned(profitT1)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Max Loss (8% stop)</span>
                      <span className={`font-mono ${maxLoss >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {formatCurrencySigned(-Math.abs(maxLoss))}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'pnl' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-200">Profit / Loss Simulator</p>
                <p className="text-[10px] text-slate-400">Adjust return % per stock and see portfolio P&L</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] text-slate-400">
                Range: -30% to +30%
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-[11px]">
              {stockWithRec.map(({ stock }) => {
                const units = unitsBySymbol[stock.symbol] ?? 0;
                const price = stock.currentPrice ?? stock.latestPrice?.close ?? 0;
                const pct = sliders[stock.symbol] ?? 0;
                const pnl = pnlBySymbol[stock.symbol] ?? 0;
                return (
                  <article
                    key={stock.symbol}
                    className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono text-[11px] text-slate-100">{stock.symbol}</p>
                        <p className="text-[10px] text-slate-500">Units: {units}</p>
                      </div>
                      <p className="text-[10px] text-slate-400">LTP: {formatCurrency(price)}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>Scenario Return</span>
                        <span className="font-mono text-slate-200">{pct.toFixed(1)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        step={0.5}
                        value={pct}
                        onChange={(e) => handleSliderChange(stock.symbol, Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>P&L for this stock</span>
                      <span
                        className={`font-mono ${pnl > 0 ? 'text-emerald-300' : pnl < 0 ? 'text-red-300' : 'text-slate-200'}`}
                      >
                        {formatCurrencySigned(pnl)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-800/80 pt-3 mt-2 text-[11px]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">Best Case (+20%)</p>
                <p
                  className={`font-mono ${
                    pnlSummary.best > 0 ? 'text-emerald-300' : pnlSummary.best < 0 ? 'text-red-300' : 'text-slate-200'
                  }`}
                >
                  {formatCurrencySigned(pnlSummary.best)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">Realistic (Current)</p>
                <p
                  className={`font-mono ${
                    pnlSummary.realistic > 0
                      ? 'text-emerald-300'
                      : pnlSummary.realistic < 0
                      ? 'text-red-300'
                      : 'text-slate-200'
                    }`}
                >
                  {formatCurrencySigned(pnlSummary.realistic)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">Worst Case (-20%)</p>
                <p
                  className={`font-mono ${
                    pnlSummary.worst > 0 ? 'text-emerald-300' : pnlSummary.worst < 0 ? 'text-red-300' : 'text-slate-200'
                  }`}
                >
                  {formatCurrencySigned(pnlSummary.worst)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
