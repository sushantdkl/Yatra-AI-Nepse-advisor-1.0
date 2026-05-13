import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, TrendingDown } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { PortfolioSummary, Stock, StockPrice } from '../types';
import { formatCurrency, formatNumber, formatPercent, formatPrice } from '../utils/formatters';
import MarketSourceBadge from '../components/ui/MarketSourceBadge';
import BuySellModal from '../components/trading/BuySellModal';
import PageHeader from '../components/ui/PageHeader';
import StateCard from '../components/ui/StateCard';
import TradingChartPanel from '../components/charts/TradingChartPanel';
import { portfolioAPI, stockAPI } from '../services/api';

const TradingPage: React.FC = () => {
  const { stocks, livePrices, marketOverview, nepseDataSource, nepseProvider } = useMarket();
  const [search, setSearch] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [prices, setPrices] = useState<StockPrice[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
  const [modal, setModal] = useState<{ stock: Stock; side: 'BUY' | 'SELL' } | null>(null);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return stocks
      .filter((stock) => !term || stock.symbol.toLowerCase().includes(term) || stock.name.toLowerCase().includes(term))
      .map((stock) => {
        const live = livePrices[stock.symbol];
        return {
          ...stock,
          currentPrice: live?.price ?? stock.currentPrice ?? stock.latestPrice?.close ?? 0,
          percentChange: live?.changePercent ?? stock.percentChange ?? stock.latestPrice?.percentChange ?? 0,
          volume: stock.volume ?? stock.latestPrice?.volume ?? 0,
        };
      })
      .sort((a, b) => (b.volume || 0) - (a.volume || 0))
      .slice(0, 80);
  }, [stocks, livePrices, search]);

  useEffect(() => {
    if (!selectedSymbol && rows[0]) setSelectedSymbol(rows[0].symbol);
  }, [rows, selectedSymbol]);

  const selectedStock = useMemo(
    () => rows.find((stock) => stock.symbol === selectedSymbol) || rows[0] || null,
    [rows, selectedSymbol]
  );

  useEffect(() => {
    if (!selectedStock) return;
    const load = async () => {
      const [priceRows, portfolioRes] = await Promise.all([
        stockAPI.getPrices(selectedStock.symbol, 365).catch(() => []),
        portfolioAPI.get().catch(() => null),
      ]);
      setPrices(Array.isArray(priceRows) ? priceRows : []);
      setPortfolio(portfolioRes);
    };
    void load();
  }, [selectedStock?.symbol]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Virtual Trading"
        title="Practice NEPSE Orders"
        subtitle="Buy and sell stocks with virtual NPR while clearly seeing whether prices are live, cached, fallback, or unavailable."
        actions={
          <MarketSourceBadge
            source={marketOverview?.source || nepseDataSource}
            provider={marketOverview?.provider || nepseProvider}
            lastUpdated={marketOverview?.kathmanduTime}
          />
        }
      />

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <p className="text-[11px] text-slate-500">Available Balance</p>
          <p className="mt-1 text-xl font-semibold text-slate-50">{formatCurrency(portfolio?.balance || 0)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <p className="text-[11px] text-slate-500">Holdings Value</p>
          <p className="mt-1 text-xl font-semibold text-slate-50">{formatCurrency(portfolio?.holdingsValue || 0)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050816] p-4">
          <p className="text-[11px] text-slate-500">Return</p>
          <p className={(portfolio?.totalProfitLoss || 0) >= 0 ? 'mt-1 text-xl font-semibold text-emerald-300' : 'mt-1 text-xl font-semibold text-red-300'}>
            {formatPercent(portfolio?.totalProfitLossPercent || 0)}
          </p>
        </div>
      </section>

      {selectedStock ? (
        <TradingChartPanel
          stock={selectedStock}
          prices={prices}
          source={marketOverview?.source || nepseDataSource}
          provider={marketOverview?.provider || nepseProvider}
          lastUpdated={marketOverview?.kathmanduTime}
          actions={
            <>
              <button
                onClick={() => setModal({ stock: selectedStock, side: 'BUY' })}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950"
              >
                <ShoppingCart className="h-4 w-4" />
                Buy
              </button>
              <button
                onClick={() => setModal({ stock: selectedStock, side: 'SELL' })}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white"
              >
                <TrendingDown className="h-4 w-4" />
                Sell
              </button>
            </>
          }
        />
      ) : (
        <StateCard title="No stock selected" message="Search or select a stock from market watch to begin trading." />
      )}

      <section className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <h2 className="text-sm font-semibold text-slate-50">Market Watch</h2>
          <input
            className="w-full rounded-lg border border-white/10 bg-[#0B1520] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent md:w-80"
            placeholder="Search symbol or company"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search virtual trading market watch"
          />
        </div>

        <div className="hidden overflow-x-auto rounded-xl border border-white/10 bg-[#050816] md:block">
          <table className="min-w-full text-xs">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Symbol</th>
                <th className="px-3 py-2 text-left font-medium">Company</th>
                <th className="px-3 py-2 text-right font-medium">Price</th>
                <th className="px-3 py-2 text-right font-medium">Change</th>
                <th className="px-3 py-2 text-right font-medium">Volume</th>
                <th className="px-3 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((stock) => (
                <tr
                  key={stock.symbol}
                  onClick={() => setSelectedSymbol(stock.symbol)}
                  className={`cursor-pointer border-t border-white/5 hover:bg-white/5 ${
                    selectedSymbol === stock.symbol ? 'bg-accent/10' : ''
                  }`}
                >
                  <td className="px-3 py-2 font-semibold text-slate-100">
                    <Link to={`/stocks/${stock.symbol}`} className="hover:text-accent" onClick={(event) => event.stopPropagation()}>
                      {stock.symbol}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-slate-300">{stock.name}</td>
                  <td className="px-3 py-2 text-right">{formatPrice(stock.currentPrice || 0)}</td>
                  <td className={(stock.percentChange || 0) >= 0 ? 'px-3 py-2 text-right text-emerald-300' : 'px-3 py-2 text-right text-red-300'}>
                    {formatPercent(stock.percentChange || 0)}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-300">{formatNumber(stock.volume || 0)}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setModal({ stock, side: 'BUY' });
                        }}
                        className="inline-flex items-center gap-1 rounded border border-emerald-400/40 px-2 py-1 text-emerald-300 hover:bg-emerald-500/10"
                      >
                        Buy
                      </button>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setModal({ stock, side: 'SELL' });
                        }}
                        className="inline-flex items-center gap-1 rounded border border-red-400/40 px-2 py-1 text-red-300 hover:bg-red-500/10"
                      >
                        Sell
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 md:hidden">
          {rows.map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => setSelectedSymbol(stock.symbol)}
              className={`rounded-xl border p-3 text-left ${
                selectedSymbol === stock.symbol ? 'border-accent bg-accent/10' : 'border-white/10 bg-[#050816]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-100">{stock.symbol}</p>
                  <p className="line-clamp-1 text-[11px] text-slate-500">{stock.name}</p>
                </div>
                <span className={(stock.percentChange || 0) >= 0 ? 'text-xs text-emerald-300' : 'text-xs text-red-300'}>
                  {formatPercent(stock.percentChange || 0)}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-50">{formatPrice(stock.currentPrice || 0)}</p>
            </button>
          ))}
        </div>
      </section>

      <BuySellModal
        open={Boolean(modal)}
        stock={modal?.stock || null}
        side={modal?.side || 'BUY'}
        onClose={() => setModal(null)}
      />
    </div>
  );
};

export default TradingPage;
