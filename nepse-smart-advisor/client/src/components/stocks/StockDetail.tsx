import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Heart, HeartOff, RefreshCw, ShoppingCart, TrendingDown } from 'lucide-react';
import { stockAPI, watchlistAPI } from '../../services/api';
import { FundamentalData, MarketSourceStatus, Recommendation, Stock, StockPrice, TechnicalIndicators } from '../../types';
import { useMarket } from '../../context/MarketContext';
import { formatNumber, formatPercent, formatPrice } from '../../utils/formatters';
import MarketSourceBadge from '../ui/MarketSourceBadge';
import PageHeader from '../ui/PageHeader';
import StateCard from '../ui/StateCard';
import BuySellModal from '../trading/BuySellModal';
import TradingChartPanel from '../charts/TradingChartPanel';
import MiniSparkline from '../charts/MiniSparkline';

type DetailTab = 'overview' | 'signals' | 'sector';

interface StockResponse {
  stock: Stock;
  latestPrice?: StockPrice | null;
  recommendation?: Recommendation | null;
  source?: MarketSourceStatus;
  provider?: string;
  kathmanduTime?: string;
  lastUpdated?: string;
  timestamp?: string;
}

const insightLabel = (stock: Stock | null, rec: Recommendation | null, technicals: Partial<TechnicalIndicators>) => {
  const change = stock?.percentChange ?? stock?.latestPrice?.percentChange ?? 0;
  const rsi = technicals.rsi ?? 50;
  if (Math.abs(change) >= 3 || rsi >= 75 || rsi <= 25) return 'High volatility';
  if (change > 0.5 || rec?.signal?.includes('BUY')) return 'Bullish momentum';
  if (change < -0.5 || rec?.signal?.includes('SELL')) return 'Bearish pressure';
  if ((stock?.volume ?? stock?.latestPrice?.volume ?? 0) <= 0) return 'Low volume caution';
  return 'Neutral movement';
};

const StockDetail: React.FC = () => {
  const { symbol } = useParams();
  const { stocks, livePrices, nepseDataSource } = useMarket();
  const [stock, setStock] = useState<Stock | null>(null);
  const [prices, setPrices] = useState<StockPrice[]>([]);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [technicals, setTechnicals] = useState<Partial<TechnicalIndicators>>({});
  const [fundamentals, setFundamentals] = useState<Partial<FundamentalData>>({});
  const [source, setSource] = useState<MarketSourceStatus>('unavailable');
  const [provider, setProvider] = useState<string | undefined>();
  const [lastUpdated, setLastUpdated] = useState<string | undefined>();
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('overview');
  const [modal, setModal] = useState<{ side: 'BUY' | 'SELL' } | null>(null);

  const upperSymbol = symbol?.toUpperCase();

  const load = useCallback(async () => {
    if (!upperSymbol) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, priceRows, technicalRes, fundamentalRes, watchlist] = await Promise.all([
        stockAPI.getBySymbol(upperSymbol) as Promise<StockResponse>,
        stockAPI.getPrices(upperSymbol, 365).catch(() => []),
        stockAPI.getTechnicals(upperSymbol).catch(() => ({})),
        stockAPI.getFundamentals(upperSymbol).catch(() => ({})),
        watchlistAPI.get().catch(() => []),
      ]);

      const nextStock = {
        ...detail.stock,
        latestPrice: detail.latestPrice || detail.stock.latestPrice || null,
      };

      setStock(nextStock);
      setPrices(Array.isArray(priceRows) ? priceRows : []);
      setRecommendation(detail.recommendation || null);
      setTechnicals(technicalRes || {});
      setFundamentals(fundamentalRes?.fundamentals || fundamentalRes || {});
      setSource(detail.source || nepseDataSource || 'unavailable');
      setProvider(detail.provider);
      setLastUpdated(detail.kathmanduTime || detail.lastUpdated || detail.timestamp);
      setInWatchlist(
        Array.isArray(watchlist) && watchlist.some((item: any) => item.symbol === upperSymbol)
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load stock detail');
    } finally {
      setLoading(false);
    }
  }, [upperSymbol, nepseDataSource]);

  useEffect(() => {
    void load();
  }, [load]);

  const live = stock ? livePrices[stock.symbol] : undefined;
  const currentPrice = live?.price ?? stock?.currentPrice ?? stock?.latestPrice?.close ?? recommendation?.currentPrice ?? 0;
  const changePct = live?.changePercent ?? stock?.percentChange ?? stock?.latestPrice?.percentChange ?? 0;
  const latest = prices[prices.length - 1] || stock?.latestPrice || null;
  const previousClose = latest?.close && latest?.priceChange != null ? latest.close - latest.priceChange : currentPrice - (stock?.priceChange || 0);
  const yearHigh = prices.length ? Math.max(...prices.map((item) => item.high || item.close || 0).filter((value) => value > 0)) : 0;
  const yearLow = prices.length ? Math.min(...prices.map((item) => item.low || item.close || 0).filter((value) => value > 0)) : 0;
  const formatMaybePrice = (value?: number | null) => (value && Number.isFinite(value) && value > 0 ? formatPrice(value) : 'N/A');
  const formatMaybeNumber = (value?: number | null) => (value && Number.isFinite(value) && value > 0 ? value.toFixed(2) : 'N/A');
  const related = useMemo(
    () => stocks.filter((item) => item.sector === stock?.sector && item.symbol !== stock?.symbol).slice(0, 5),
    [stocks, stock?.sector, stock?.symbol]
  );
  const insight = useMemo(() => insightLabel(stock, recommendation, technicals), [stock, recommendation, technicals]);

  const chartStock = stock
    ? {
        ...stock,
        currentPrice,
        percentChange: changePct,
        volume: stock.volume ?? stock.latestPrice?.volume ?? latest?.volume ?? 0,
      }
    : null;

  const toggleWatchlist = async () => {
    if (!upperSymbol) return;
    try {
      if (inWatchlist) {
        await watchlistAPI.remove(upperSymbol);
        setInWatchlist(false);
        toast.success(`${upperSymbol} removed from watchlist`);
      } else {
        await watchlistAPI.add(upperSymbol);
        setInWatchlist(true);
        toast.success(`${upperSymbol} added to watchlist`);
      }
    } catch {
      toast.error('Unable to update watchlist');
    }
  };

  if (loading) return <div className="h-96 rounded-xl bg-white/5 animate-pulse" />;

  if (error || !stock) {
    return (
      <StateCard
        tone="error"
        title="Stock detail unavailable"
        message={error || 'This stock could not be loaded safely.'}
        onAction={() => void load()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Market / Stock Detail"
        title={`${stock.symbol} - ${stock.name}`}
        subtitle={`${stock.sector || 'Unknown sector'} stock detail with Yatra technical chart, AI insight, and virtual trading actions.`}
        actions={
          <>
            <MarketSourceBadge source={source} provider={provider} lastUpdated={lastUpdated} />
            <button
              onClick={() => void load()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
              aria-label="Refresh stock detail"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          { label: 'LTP', value: formatPrice(currentPrice), className: 'text-slate-50' },
          { label: 'Change', value: formatPercent(changePct), className: changePct >= 0 ? 'text-emerald-300' : 'text-red-300' },
          { label: 'Volume', value: stock.volume || latest?.volume ? formatNumber(stock.volume ?? latest?.volume ?? 0) : 'N/A', className: 'text-slate-50' },
          { label: 'Open', value: formatMaybePrice(latest?.open), className: 'text-slate-50' },
          { label: 'High / Low', value: `${formatMaybePrice(latest?.high)} / ${formatMaybePrice(latest?.low)}`, className: 'text-slate-50' },
          { label: 'AI Insight', value: insight, className: 'text-sky-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/10 bg-[#050816] p-3">
            <p className="text-[11px] text-slate-500">{item.label}</p>
            <p className={`mt-1 text-sm font-semibold ${item.className}`}>{item.value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setModal({ side: 'BUY' })}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          <ShoppingCart className="h-4 w-4" />
          Buy
        </button>
        <button
          onClick={() => setModal({ side: 'SELL' })}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white hover:bg-red-400 focus:outline-none focus:ring-2 focus:ring-red-300"
        >
          <TrendingDown className="h-4 w-4" />
          Sell
        </button>
        <button
          onClick={() => void toggleWatchlist()}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
        >
          {inWatchlist ? <HeartOff className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
          {inWatchlist ? 'Remove Watchlist' : 'Add Watchlist'}
        </button>
      </div>

      <TradingChartPanel
        stock={chartStock}
        prices={prices}
        recommendation={recommendation}
        technicals={technicals}
        source={source}
        provider={provider}
        lastUpdated={lastUpdated}
      />

      <section className="rounded-xl border border-white/10 bg-[#050816]">
        <div className="flex overflow-x-auto border-b border-white/10 text-xs">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'signals', label: 'AI Signals' },
            { id: 'sector', label: 'Related Sector' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as DetailTab)}
              className={`min-h-10 min-w-28 border-b-2 px-3 font-semibold focus:outline-none focus:ring-2 focus:ring-accent ${
                tab === item.id ? 'border-accent text-accent' : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="p-4">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <InfoRow label="P/E" value={formatMaybeNumber(fundamentals.pe)} />
              <InfoRow label="EPS" value={formatMaybeNumber(fundamentals.eps)} />
              <InfoRow label="Dividend Yield" value={fundamentals.dividendYield ? formatPercent(fundamentals.dividendYield) : 'N/A'} />
              <InfoRow label="Book Value" value={formatMaybePrice(fundamentals.bookValue)} />
              <InfoRow label="PBV" value={fundamentals.bookValue && currentPrice ? (currentPrice / fundamentals.bookValue).toFixed(2) : 'N/A'} />
              <InfoRow label="Previous Close" value={formatMaybePrice(previousClose)} />
              <InfoRow label="Open" value={formatMaybePrice(latest?.open)} />
              <InfoRow label="High" value={formatMaybePrice(latest?.high)} />
              <InfoRow label="Low" value={formatMaybePrice(latest?.low)} />
              <InfoRow label="52-Week High / Low" value={yearHigh && yearLow ? `${formatPrice(yearHigh)} / ${formatPrice(yearLow)}` : 'N/A'} />
              <InfoRow label="Last traded time" value={lastUpdated || latest?.date || 'N/A'} />
            </div>
          )}
          {tab === 'signals' && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <InfoRow label="Confidence" value={`${(recommendation?.confidenceScore ?? 0).toFixed(0)}%`} />
                <InfoRow label="Risk Score" value={`${(recommendation?.riskScore ?? Math.max(0, 100 - (recommendation?.confidenceScore ?? 0))).toFixed(0)}%`} />
                <InfoRow label="Signal" value={recommendation?.signal?.replace('_', ' ') || 'HOLD'} />
              </div>
              <p className="rounded-lg border border-white/10 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300">
                {recommendation?.reasoning || 'Yatra has not generated a detailed recommendation for this symbol yet.'}
              </p>
              <p className="text-[11px] text-slate-500">Educational insight only, not financial advice.</p>
            </div>
          )}
          {tab === 'sector' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => {
                const values = [
                  item.latestPrice?.open ?? item.currentPrice ?? 0,
                  item.latestPrice?.low ?? item.currentPrice ?? 0,
                  item.currentPrice ?? item.latestPrice?.close ?? 0,
                  item.latestPrice?.high ?? item.currentPrice ?? 0,
                ].filter((value) => value > 0);
                return (
                  <Link
                    key={item.symbol}
                    to={`/stocks/${item.symbol}`}
                    className="rounded-xl border border-white/10 bg-slate-950/50 p-3 hover:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-100">{item.symbol}</p>
                        <p className="line-clamp-1 text-[11px] text-slate-500">{item.name}</p>
                      </div>
                      <span className={(item.percentChange ?? 0) >= 0 ? 'text-xs text-emerald-300' : 'text-xs text-red-300'}>
                        {formatPercent(item.percentChange ?? 0)}
                      </span>
                    </div>
                    <MiniSparkline values={values.length ? values : [0]} positive={(item.percentChange ?? 0) >= 0} />
                  </Link>
                );
              })}
              {!related.length && <StateCard title="No related stocks" message="No other stocks are available for this sector yet." />}
            </div>
          )}
        </div>
      </section>

      <BuySellModal
        open={Boolean(modal)}
        stock={chartStock}
        side={modal?.side || 'BUY'}
        onClose={() => setModal(null)}
        onCompleted={() => void load()}
      />
    </div>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3">
    <p className="text-[11px] text-slate-500">{label}</p>
    <p className="mt-1 text-sm font-semibold text-slate-100">{value}</p>
  </div>
);

export default StockDetail;
