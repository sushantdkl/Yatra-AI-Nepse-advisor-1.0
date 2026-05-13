import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Heart, HeartOff, RefreshCw } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { Stock } from '../types';
import { formatNumber, formatPercent, formatPrice, getSignalColor, getSignalLabel } from '../utils/formatters';
import MarketSourceBadge from '../components/ui/MarketSourceBadge';
import BuySellModal from '../components/trading/BuySellModal';
import { watchlistAPI } from '../services/api';

const BASE_SECTORS = [
  'All',
  'Banking',
  'Commercial Bank',
  'Hydropower',
  'Insurance',
  'Life Insurance',
  'Non-Life Insurance',
  'Finance',
  'Microfinance',
  'Manufacturing',
  'Others',
];

type SortMode =
  | 'symbol_asc'
  | 'price_desc'
  | 'price_asc'
  | 'change_desc'
  | 'change_asc'
  | 'volume_desc'
  | 'turnover_desc';

const sectorMatches = (stockSector: string | undefined, selected: string) => {
  if (selected === 'All') return true;
  const normalized = (stockSector || 'Others').toLowerCase();
  const selectedNormalized = selected.toLowerCase();
  if (selectedNormalized === 'others') return normalized === 'other' || normalized === 'others';
  if (selectedNormalized === 'insurance') return normalized.includes('insurance');
  if (selectedNormalized === 'manufacturing') return normalized.includes('manufacturing');
  return normalized === selectedNormalized || normalized.includes(selectedNormalized);
};

const StocksPage: React.FC = () => {
  const { stocks, recommendations, livePrices, loading, error, refreshData, marketOverview, nepseDataSource, nepseProvider } = useMarket();
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortMode>('symbol_asc');
  const [modal, setModal] = useState<{ stock: Stock; side: 'BUY' | 'SELL' } | null>(null);
  const [watchlistSymbols, setWatchlistSymbols] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  const sectorOptions = useMemo(() => {
    const discovered = stocks.map((stock) => stock.sector || 'Others').filter(Boolean);
    return ['All', ...Array.from(new Set([...BASE_SECTORS.filter((item) => item !== 'All'), ...discovered])).sort()];
  }, [stocks]);

  useEffect(() => {
    const loadWatchlist = async () => {
      try {
        const items = await watchlistAPI.get();
        if (Array.isArray(items)) {
          setWatchlistSymbols(new Set(items.map((item: any) => String(item.symbol).toUpperCase())));
        } else if (items && Array.isArray((items as any).symbols)) {
          setWatchlistSymbols(new Set((items as any).symbols.map((symbol: string) => symbol.toUpperCase())));
        }
      } catch {
        setWatchlistSymbols(new Set());
      }
    };
    void loadWatchlist();
  }, []);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    let filtered = stocks;

    filtered = filtered.filter((s) => sectorMatches((s.sector || 'Others').toString(), sector));
    if (term) {
      filtered = filtered.filter(
        (s) =>
          s.symbol.toLowerCase().includes(term) ||
          (s.name || '').toLowerCase().includes(term)
      );
    }

    const mapped = filtered.map((s) => {
      const live = livePrices[s.symbol];
      const rec = recommendations.find((r) => r.symbol === s.symbol);
      const price = live?.price ?? s.currentPrice ?? s.latestPrice?.close ?? 0;
      const changePct = live?.changePercent ?? s.percentChange ?? 0;
      const volume = s.volume ?? 0;
      const turnover = s.latestPrice?.turnover ?? price * volume;
      return { stock: s, rec, price, changePct, volume, turnover };
    });

    mapped.sort((a, b) => {
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'change_desc') return b.changePct - a.changePct;
      if (sortBy === 'change_asc') return a.changePct - b.changePct;
      if (sortBy === 'volume_desc') return b.volume - a.volume;
      if (sortBy === 'turnover_desc') return b.turnover - a.turnover;
      return a.stock.symbol.localeCompare(b.stock.symbol);
    });

    return mapped;
  }, [stocks, recommendations, livePrices, search, sector, sortBy]);

  const displayedRows = rows;
  const firstVisible = rows.length ? 1 : 0;
  const lastVisible = rows.length;

  useEffect(() => {
    if (import.meta.env.PROD) return;
    console.info('Yatra market count trace', {
      frontendReceivedCount: stocks.length,
      filteredCount: rows.length,
      frontendDisplayedCount: displayedRows.length,
    });
  }, [stocks.length, rows.length, displayedRows.length]);

  const goToSymbol = (symbol: string) => navigate(`/stocks/${symbol}`);

  const toggleWatchlist = async (stock: Stock) => {
    const symbol = stock.symbol.toUpperCase();
    const isAdded = watchlistSymbols.has(symbol);
    try {
      if (isAdded) {
        await watchlistAPI.remove(symbol);
        setWatchlistSymbols((prev) => {
          const next = new Set(prev);
          next.delete(symbol);
          return next;
        });
        toast.success(`${symbol} removed from watchlist`);
      } else {
        await watchlistAPI.add(symbol);
        setWatchlistSymbols((prev) => new Set(prev).add(symbol));
        toast.success(`${symbol} added to watchlist`);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to update watchlist');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">Stocks</h1>
          <p className="text-xs text-gray-400">
            Browse NEPSE listed stocks with live prices, signals and sector filters.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <input
            className="flex-1 bg-[#0B1520] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            placeholder="Search by symbol or company name"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />
          <select
            className="bg-[#0B1520] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="symbol_asc">Symbol A-Z</option>
            <option value="price_desc">Price high to low</option>
            <option value="price_asc">Price low to high</option>
            <option value="change_desc">Change % high to low</option>
            <option value="change_asc">Change % low to high</option>
            <option value="volume_desc">Volume high to low</option>
            <option value="turnover_desc">Turnover high to low</option>
          </select>
          <MarketSourceBadge
            source={marketOverview?.source || nepseDataSource}
            provider={marketOverview?.provider || nepseProvider}
            lastUpdated={marketOverview?.kathmanduTime}
          />
          <button
            onClick={() => void refreshData()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-100">
          {error}
          <button onClick={() => void refreshData()} className="ml-3 underline">
            Retry
          </button>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
        {sectorOptions.map((s) => (
          <button
            key={s}
            onClick={() => {
              setSector(s);
            }}
            className={`whitespace-nowrap px-3 py-1 rounded-full border transition-colors ${
              sector === s
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-white/10 text-gray-200 hover:border-accent/70'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1 rounded-xl border border-white/10 bg-[#050816] px-3 py-2 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Showing {firstVisible}-{lastVisible} of {rows.length} stocks
          {stocks.length !== rows.length ? ` (filtered from ${stocks.length})` : ''}
        </span>
        <span className="text-slate-500">
          Backend live row count: {marketOverview?.marketRowCount ?? stocks.length}
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-[#050B12] border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-white/5 text-gray-400">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Symbol</th>
                <th className="px-3 py-2 text-left font-medium">Company</th>
                <th className="px-3 py-2 text-left font-medium">Sector</th>
                <th className="px-3 py-2 text-right font-medium">Price</th>
                <th className="px-3 py-2 text-right font-medium">Change%</th>
                <th className="px-3 py-2 text-right font-medium">Volume</th>
                <th className="px-3 py-2 text-center font-medium">Signal</th>
                <th className="px-3 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 8 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse border-t border-white/5">
                      {Array.from({ length: 8 }).map((__, c) => (
                        <td key={c} className="px-3 py-2">
                          <div className="h-3 bg-white/5 rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : displayedRows.map(({ stock, rec, price, changePct, volume }) => (
                    <tr
                      key={stock.symbol}
                      className={`border-t border-white/5 cursor-pointer hover:bg-white/5 ${
                        changePct > 0
                          ? 'border-l-4 border-l-emerald-500/70'
                          : changePct < 0
                          ? 'border-l-4 border-l-red-500/70'
                          : 'border-l-4 border-l-amber-400/70'
                      }`}
                      onClick={() => goToSymbol(stock.symbol)}
                    >
                      <td className="px-3 py-2 font-semibold">{stock.symbol}</td>
                      <td className="px-3 py-2 text-gray-200">{stock.name}</td>
                      <td className="px-3 py-2 text-gray-400">{stock.sector}</td>
                      <td className="px-3 py-2 text-right">{formatPrice(price)}</td>
                      <td
                        className={`px-3 py-2 text-right ${
                          changePct > 0
                            ? 'text-emerald-400'
                            : changePct < 0
                            ? 'text-red-400'
                            : 'text-gray-300'
                        }`}
                      >
                        {formatPercent(changePct)}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-300">{formatNumber(volume)}</td>
                      <td className="px-3 py-2 text-center">
                        {rec && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSignalColor(
                              rec.signal
                            )}`}
                          >
                            {getSignalLabel(rec.signal)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void toggleWatchlist(stock);
                          }}
                          className="mr-1 inline-flex items-center justify-center rounded border border-sky-400/40 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/10"
                          aria-label={`${watchlistSymbols.has(stock.symbol.toUpperCase()) ? 'Remove' : 'Add'} ${stock.symbol} watchlist`}
                        >
                          {watchlistSymbols.has(stock.symbol.toUpperCase()) ? <HeartOff className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setModal({ stock: { ...stock, currentPrice: price }, side: 'BUY' });
                          }}
                          className="px-2 py-1 rounded border border-emerald-400/40 text-emerald-300 text-[11px] hover:bg-emerald-500/10"
                        >
                          Buy
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setModal({ stock: { ...stock, currentPrice: price }, side: 'SELL' });
                          }}
                          className="ml-1 px-2 py-1 rounded border border-red-400/40 text-red-300 text-[11px] hover:bg-red-500/10"
                        >
                          Sell
                        </button>
                      </td>
                    </tr>
                  ))}
              {!loading && displayedRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-xs text-gray-500">
                    No stocks match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="grid gap-3 md:hidden">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-20 bg-white/5 rounded-xl animate-pulse" />
            ))
          : displayedRows.map(({ stock, rec, price, changePct, volume }) => (
              <div
                key={stock.symbol}
                onClick={() => goToSymbol(stock.symbol)}
                className={`text-left bg-[#0B1520] border border-white/10 rounded-xl p-3 space-y-1 cursor-pointer ${
                  changePct > 0
                    ? 'border-l-4 border-l-emerald-500/70'
                    : changePct < 0
                    ? 'border-l-4 border-l-red-500/70'
                    : 'border-l-4 border-l-amber-400/70'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-semibold">{stock.symbol}</div>
                    <div className="text-[11px] text-gray-400 line-clamp-1">{stock.name}</div>
                  </div>
                  {rec && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSignalColor(
                        rec.signal
                      )}`}
                    >
                      {getSignalLabel(rec.signal)}
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-end text-xs mt-1">
                  <div>
                    <div className="text-sm font-semibold">{formatPrice(price)}</div>
                    <div
                      className={
                        changePct > 0
                          ? 'text-emerald-400'
                          : changePct < 0
                          ? 'text-red-400'
                          : 'text-gray-300'
                      }
                    >
                      {formatPercent(changePct)}
                    </div>
                  </div>
                  <div className="text-[11px] text-gray-400 text-right">
                    <div>{stock.sector}</div>
                    <div>Vol {formatNumber(volume)}</div>
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void toggleWatchlist(stock);
                    }}
                    className="flex min-h-9 items-center justify-center rounded border border-sky-400/40 px-2 py-1 text-[11px] text-sky-300"
                    aria-label={`${watchlistSymbols.has(stock.symbol.toUpperCase()) ? 'Remove' : 'Add'} ${stock.symbol} watchlist`}
                  >
                    {watchlistSymbols.has(stock.symbol.toUpperCase()) ? <HeartOff className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setModal({ stock: { ...stock, currentPrice: price }, side: 'BUY' });
                    }}
                    className="flex-1 rounded border border-emerald-400/40 px-2 py-1 text-[11px] text-emerald-300"
                  >
                    Buy
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setModal({ stock: { ...stock, currentPrice: price }, side: 'SELL' });
                    }}
                    className="flex-1 rounded border border-red-400/40 px-2 py-1 text-[11px] text-red-300"
                  >
                    Sell
                  </button>
                </div>
              </div>
            ))}
        {!loading && displayedRows.length === 0 && (
          <div className="text-xs text-gray-500 text-center py-4">No stocks match your filters.</div>
        )}
      </div>

      <BuySellModal
        open={Boolean(modal)}
        stock={modal?.stock || null}
        side={modal?.side || 'BUY'}
        onClose={() => setModal(null)}
      />
    </div>
  );
};

export default StocksPage;
