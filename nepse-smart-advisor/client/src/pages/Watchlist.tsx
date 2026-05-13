import React, { useEffect, useMemo, useState } from 'react';
import { watchlistAPI } from '../services/api';
import { useMarket } from '../context/MarketContext';
import { Stock } from '../types';
import StockCard from '../components/stocks/StockCard';
import { formatPercent } from '../utils/formatters';
import { LineChart } from 'lucide-react';

type SortMode = 'RECENT' | 'ALPHA' | 'SIGNAL';

const WatchlistPage: React.FC = () => {
  const { stocks, recommendations, livePrices } = useMarket();
  const [symbols, setSymbols] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortMode>('RECENT');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await watchlistAPI.get();
        if (Array.isArray(res)) {
          setSymbols(res.map((s: any) => s.symbol));
        } else if (res && Array.isArray((res as any).symbols)) {
          setSymbols((res as any).symbols);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const items = useMemo(() => {
    const map = new Map<string, Stock>();
    for (const s of stocks) {
      map.set(s.symbol, s);
    }
    return symbols
      .map((sym) => map.get(sym))
      .filter(Boolean) as Stock[];
  }, [symbols, stocks]);

  const decorated = useMemo(() => {
    const enriched = items.map((s) => {
      const rec = recommendations.find((r) => r.symbol === s.symbol);
      const live = livePrices[s.symbol];
      const changePct = live?.changePercent ?? s.percentChange ?? 0;
      return { stock: s, rec, changePct };
    });

    let list = enriched;
    if (search.trim()) {
      const term = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.stock.symbol.toLowerCase().includes(term) ||
          (i.stock.name || '').toLowerCase().includes(term)
      );
    }

    if (sortBy === 'ALPHA') {
      list = [...list].sort((a, b) => a.stock.symbol.localeCompare(b.stock.symbol));
    } else if (sortBy === 'SIGNAL') {
      list = [...list].sort((a, b) => (b.rec?.confidenceScore ?? 0) - (a.rec?.confidenceScore ?? 0));
    }
    return list;
  }, [items, recommendations, livePrices, sortBy, search]);

  const handleRemove = async (symbol: string) => {
    await watchlistAPI.remove(symbol);
    setSymbols((prev) => prev.filter((s) => s !== symbol));
  };

  const handleAdd = async (symbol: string) => {
    if (!symbol || symbols.includes(symbol)) return;
    await watchlistAPI.add(symbol);
    setSymbols((prev) => [symbol, ...prev]);
  };

  if (!loading && symbols.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center gap-3 py-10 text-sm">
        <div className="w-28 h-28 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
          <LineChart className="h-10 w-10 text-accent" />
        </div>
        <div className="space-y-1 max-w-xs">
          <div className="font-semibold">Your watchlist is empty</div>
          <div className="text-xs text-gray-400">
            Add stocks from the detail page or search below to start tracking them here.
          </div>
        </div>
        <WatchlistSearchBar
          search={search}
          setSearch={setSearch}
          onAdd={handleAdd}
          allStocks={stocks}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">Watchlist</h1>
          <p className="text-xs text-gray-400">
            Keep your key counters in one place with live prices and signals.
          </p>
        </div>
        <WatchlistSearchBar
          search={search}
          setSearch={setSearch}
          onAdd={handleAdd}
          allStocks={stocks}
        />
      </div>

      <div className="flex items-center gap-3 text-xs">
        <span className="text-gray-400">Sort by</span>
        <select
          className="bg-[#050B12] border border-white/10 rounded px-2 py-1 text-xs"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortMode)}
        >
          <option value="RECENT">Recent</option>
          <option value="ALPHA">Alphabetical</option>
          <option value="SIGNAL">Signal</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-20 bg-white/5 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {decorated.map(({ stock, rec, changePct }) => (
            <div
              key={stock.symbol}
              className="flex items-center gap-3 bg-[#050B12] border border-white/10 rounded-xl p-3"
            >
              <div className="flex-1 min-w-0">
                <StockCard stock={stock} recommendation={rec} />
              </div>
              <div className="hidden sm:flex flex-col items-end text-[11px] text-gray-400 w-24">
                <span>Change</span>
                <span
                  className={
                    changePct > 0
                      ? 'text-emerald-400'
                      : changePct < 0
                      ? 'text-red-400'
                      : 'text-gray-300'
                  }
                >
                  {formatPercent(changePct)}
                </span>
              </div>
              <button
                onClick={() => handleRemove(stock.symbol)}
                className="text-[11px] px-2 py-1 rounded-full border border-red-500/70 text-red-400 hover:bg-red-500/10"
              >
                Remove
              </button>
            </div>
          ))}
          {!loading && decorated.length === 0 && (
            <div className="text-xs text-gray-500">No watchlist item matches your search.</div>
          )}
        </div>
      )}
    </div>
  );
};

interface SearchProps {
  search: string;
  setSearch: (v: string) => void;
  onAdd: (symbol: string) => void;
  allStocks: Stock[];
}

const WatchlistSearchBar: React.FC<SearchProps> = ({ search, setSearch, onAdd, allStocks }) => {
  const suggestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return [] as Stock[];
    return allStocks
      .filter(
        (s) =>
          s.symbol.toLowerCase().includes(term) || (s.name || '').toLowerCase().includes(term)
      )
      .slice(0, 5);
  }, [search, allStocks]);

  return (
    <div className="relative w-full md:w-80 text-xs">
      <input
        className="w-full bg-[#050B12] border border-white/10 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-accent"
        placeholder="Search any stock to add"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-[#020617] border border-white/10 rounded-lg max-h-52 overflow-y-auto">
          {suggestions.map((s) => (
            <button
              key={s.symbol}
              onClick={() => {
                onAdd(s.symbol);
                setSearch('');
              }}
              className="w-full text-left px-3 py-1.5 text-[11px] hover:bg-white/5 flex items-center justify-between"
            >
              <span>
                <span className="font-semibold mr-1">{s.symbol}</span>
                <span className="text-gray-400">{s.name}</span>
              </span>
              <span className="text-gray-500">Add</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default WatchlistPage;
