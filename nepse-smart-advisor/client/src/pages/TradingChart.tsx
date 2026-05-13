import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Heart, HeartOff, Search, ShoppingCart, TrendingDown } from 'lucide-react';
import { stockAPI, watchlistAPI } from '../services/api';
import { Recommendation, Stock, StockPrice, TechnicalIndicators } from '../types';
import { useMarket } from '../context/MarketContext';
import PageHeader from '../components/ui/PageHeader';
import StateCard from '../components/ui/StateCard';
import TradingChartPanel from '../components/charts/TradingChartPanel';
import BuySellModal from '../components/trading/BuySellModal';
import MarketSourceBadge from '../components/ui/MarketSourceBadge';
import { formatNumber, formatPrice } from '../utils/formatters';

const TradingChartPage: React.FC = () => {
  const { stocks, livePrices, nepseDataSource, marketOverview, nepseProvider } = useMarket();
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [stock, setStock] = useState<Stock | null>(null);
  const [prices, setPrices] = useState<StockPrice[]>([]);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [technicals, setTechnicals] = useState<Partial<TechnicalIndicators>>({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [modal, setModal] = useState<{ side: 'BUY' | 'SELL' } | null>(null);

  useEffect(() => {
    if (!selectedSymbol && stocks[0]) setSelectedSymbol(stocks[0].symbol);
  }, [selectedSymbol, stocks]);

  const suggestions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return stocks.slice(0, 8);
    return stocks
      .filter((item) => item.symbol.toLowerCase().includes(term) || item.name.toLowerCase().includes(term))
      .slice(0, 8);
  }, [query, stocks]);

  const load = useCallback(async () => {
    if (!selectedSymbol) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, priceRows, technicalRes, watchlist] = await Promise.all([
        stockAPI.getBySymbol(selectedSymbol),
        stockAPI.getPrices(selectedSymbol, 365).catch(() => []),
        stockAPI.getTechnicals(selectedSymbol).catch(() => ({})),
        watchlistAPI.get().catch(() => []),
      ]);
      const live = livePrices[selectedSymbol];
      setStock({
        ...detail.stock,
        currentPrice: live?.price ?? detail.stock.currentPrice ?? detail.latestPrice?.close ?? 0,
        percentChange: live?.changePercent ?? detail.stock.percentChange ?? detail.latestPrice?.percentChange ?? 0,
        latestPrice: detail.latestPrice || detail.stock.latestPrice || null,
      });
      setRecommendation(detail.recommendation || null);
      setPrices(Array.isArray(priceRows) ? priceRows : []);
      setTechnicals(technicalRes || {});
      setInWatchlist(Array.isArray(watchlist) && watchlist.some((item: any) => item.symbol === selectedSymbol));
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load trading chart');
    } finally {
      setLoading(false);
    }
  }, [selectedSymbol, livePrices]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleWatchlist = async () => {
    if (!selectedSymbol) return;
    try {
      if (inWatchlist) {
        await watchlistAPI.remove(selectedSymbol);
        setInWatchlist(false);
      } else {
        await watchlistAPI.add(selectedSymbol);
        setInWatchlist(true);
      }
      toast.success('Watchlist updated');
    } catch {
      toast.error('Unable to update watchlist');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Charts"
        title="Yatra Live Technical Chart"
        subtitle="Interactive, responsive technical analysis for NEPSE symbols with virtual trading actions."
      />

      <section className="rounded-xl border border-white/10 bg-[#050816] p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-9 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            placeholder="Search stock symbol or company"
            aria-label="Search stock for trading chart"
          />
          {query && (
            <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-lg border border-white/10 bg-slate-950 p-1 shadow-xl">
              {suggestions.map((item) => (
                <button
                  key={item.symbol}
                  onClick={() => {
                    setSelectedSymbol(item.symbol);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <span className="font-semibold text-slate-100">{item.symbol}</span>
                  <span className="line-clamp-1 text-slate-500">{item.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <p className="text-[11px] text-slate-500">Selected Symbol</p>
          <p className="mt-1 text-lg font-semibold text-slate-50">{stock?.symbol || selectedSymbol || 'None'}</p>
          <p className="text-[11px] text-slate-500">{stock?.name || 'Choose a symbol to inspect'}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <p className="text-[11px] text-slate-500">Live Price Card</p>
          <p className="mt-1 text-lg font-semibold text-slate-50">
            {formatPrice(stock?.currentPrice ?? stock?.latestPrice?.close ?? 0)}
          </p>
          <p className="text-[11px] text-slate-500">Volume {formatNumber(stock?.volume ?? stock?.latestPrice?.volume ?? 0)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] text-slate-500">Market Status</p>
              <p className={marketOverview?.isMarketOpen ? 'mt-1 text-lg font-semibold text-emerald-300' : 'mt-1 text-lg font-semibold text-red-300'}>
                {marketOverview?.isMarketOpen ? 'Open' : 'Closed'}
              </p>
            </div>
            <MarketSourceBadge
              source={marketOverview?.source || nepseDataSource}
              provider={marketOverview?.provider || nepseProvider}
              lastUpdated={marketOverview?.kathmanduTime}
            />
          </div>
        </div>
      </section>

      {error ? (
        <StateCard tone="error" title="Chart unavailable" message={error} onAction={() => void load()} />
      ) : (
        <TradingChartPanel
          stock={stock}
          prices={prices}
          recommendation={recommendation}
          technicals={technicals}
          source={marketOverview?.source || nepseDataSource}
          provider={marketOverview?.provider || nepseProvider}
          lastUpdated={marketOverview?.kathmanduTime}
          loading={loading}
          actions={
            <>
              <button
                onClick={() => setModal({ side: 'BUY' })}
                disabled={!stock}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4" />
                Buy
              </button>
              <button
                onClick={() => setModal({ side: 'SELL' })}
                disabled={!stock}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white disabled:opacity-50"
              >
                <TrendingDown className="h-4 w-4" />
                Sell
              </button>
              <button
                onClick={() => void toggleWatchlist()}
                disabled={!stock}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 disabled:opacity-50"
              >
                {inWatchlist ? <HeartOff className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
                Watchlist
              </button>
            </>
          }
        />
      )}

      <BuySellModal
        open={Boolean(modal)}
        stock={stock}
        side={modal?.side || 'BUY'}
        onClose={() => setModal(null)}
        onCompleted={() => void load()}
      />
    </div>
  );
};

export default TradingChartPage;
