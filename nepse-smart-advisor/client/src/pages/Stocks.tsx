import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMarket } from '../context/MarketContext';
import { Sector } from '../types';
import { formatNumber, formatPercent, formatPrice, getSignalColor, getSignalLabel } from '../utils/formatters';

const SECTORS: (Sector | 'All')[] = [
  'All',
  'Banking',
  'Hydropower',
  'Insurance',
  'Finance',
  'Microfinance',
  'Manufacturing',
];

const PAGE_SIZE = 20;

const StocksPage: React.FC = () => {
  const { stocks, recommendations, livePrices, loading } = useMarket();
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState<'All' | Sector>('All');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    let filtered = stocks;

    if (sector !== 'All') {
      filtered = filtered.filter((s) => (s.sector || '').toString() === sector);
    }
    if (term) {
      filtered = filtered.filter(
        (s) =>
          s.symbol.toLowerCase().includes(term) ||
          (s.name || '').toLowerCase().includes(term)
      );
    }

    return filtered.map((s) => {
      const live = livePrices[s.symbol];
      const rec = recommendations.find((r) => r.symbol === s.symbol);
      const price = live?.price ?? s.currentPrice ?? s.latestPrice?.close ?? 0;
      const changePct = live?.changePercent ?? s.percentChange ?? 0;
      const volume = s.volume ?? 0;
      return { stock: s, rec, price, changePct, volume };
    });
  }, [stocks, recommendations, livePrices, search, sector]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const paged = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const goToSymbol = (symbol: string) => navigate(`/stocks/${symbol}`);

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
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
        {SECTORS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setSector(s as any);
              setPage(1);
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
                : paged.map(({ stock, rec, price, changePct, volume }) => (
                    <tr
                      key={stock.symbol}
                      className="border-t border-white/5 hover:bg-white/5 cursor-pointer"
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
                            goToSymbol(stock.symbol);
                          }}
                          className="px-3 py-1 rounded-full border border-accent text-accent text-[11px] hover:bg-accent/10"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
              {!loading && paged.length === 0 && (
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
          : paged.map(({ stock, rec, price, changePct, volume }) => (
              <button
                key={stock.symbol}
                onClick={() => goToSymbol(stock.symbol)}
                className="text-left bg-[#0B1520] border border-white/10 rounded-xl p-3 space-y-1"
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
              </button>
            ))}
        {!loading && paged.length === 0 && (
          <div className="text-xs text-gray-500 text-center py-4">No stocks match your filters.</div>
        )}
      </div>

      {/* Pagination */}
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-2 text-xs mt-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 rounded-full border border-white/10 disabled:opacity-40 disabled:cursor-default hover:border-accent/70"
          >
            Previous
          </button>
          <span className="text-gray-400">
            Page {page} of {pageCount}
          </span>
          <button
            disabled={page === pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="px-3 py-1 rounded-full border border-white/10 disabled:opacity-40 disabled:cursor-default hover:border-accent/70"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default StocksPage;
