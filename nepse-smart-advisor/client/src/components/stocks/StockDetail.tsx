import React, { useEffect, useMemo, useState } from 'react';
import { Heart, HeartOff } from 'lucide-react';
import { useParams } from 'react-router-dom';
import stockService from '../../services/stockService';
import recommendationService from '../../services/recommendationService';
import { stockAPI, watchlistAPI } from '../../services/api';
import { Recommendation, Stock, StockPrice, TechnicalIndicators, FundamentalData } from '../../types';
import { useMarket } from '../../context/MarketContext';
import PriceChart from '../charts/PriceChart';
import VolumeChart from '../charts/VolumeChart';
import IndicatorChart from '../charts/IndicatorChart';
import InstitutionalAlert from './InstitutionalAlert';
import {
  formatPrice,
  formatPercent,
  formatNumber,
  formatDate,
  getSignalColor,
  getSignalLabel,
} from '../../utils/formatters';
import { getBollingerPosition, getMACDSignal, getRSIStatus } from '../../utils/technicalIndicators';

const StockDetail: React.FC = () => {
  const { symbol } = useParams();
  const { livePrices } = useMarket();

  const [stock, setStock] = useState<Stock | null>(null);
  const [prices, setPrices] = useState<StockPrice[]>([]);
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [technicals, setTechnicals] = useState<Partial<TechnicalIndicators>>({});
  const [fundamentals, setFundamentals] = useState<Partial<FundamentalData>>({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'technical' | 'fundamental' | 'institutional'>('technical');
  const [inWatchlist, setInWatchlist] = useState(false);
  const [savingWatchlist, setSavingWatchlist] = useState(false);

  useEffect(() => {
    if (!symbol) return;
    const load = async () => {
      setLoading(true);
      try {
        const [{ stock, recommendation: stockRec }, prices, technicalResp, fundamentalResp, watchlist] =
          await Promise.all([
            stockService.getStock(symbol),
            stockService.getPrices(symbol, 180),
            stockAPI.getTechnicals(symbol),
            stockAPI.getFundamentals(symbol),
            watchlistAPI.get().catch(() => [] as any),
          ] as any);

        setStock(stock);
        setPrices(prices || []);
        setRec(stockRec || null);
        setTechnicals(technicalResp || {});
        setFundamentals(fundamentalResp?.fundamentals || fundamentalResp || {});

        if (Array.isArray(watchlist)) {
          setInWatchlist(watchlist.some((s: Stock) => s.symbol === stock.symbol));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [symbol]);

  const live = stock ? livePrices[stock.symbol] : undefined;
  const currentPrice = stock
    ? live?.price ?? stock.currentPrice ?? stock.latestPrice?.close ?? rec?.currentPrice ?? 0
    : 0;
  const changePct = stock ? live?.changePercent ?? stock.percentChange ?? 0 : 0;

  const handleToggleWatchlist = async () => {
    if (!stock || !symbol) return;
    setSavingWatchlist(true);
    try {
      if (inWatchlist) {
        await watchlistAPI.remove(symbol);
        setInWatchlist(false);
      } else {
        await watchlistAPI.add(symbol);
        setInWatchlist(true);
      }
    } finally {
      setSavingWatchlist(false);
    }
  };

  const rsiStatus = getRSIStatus(technicals.rsi ?? 50);
  const macdSignal = getMACDSignal(technicals.macd ?? 0, technicals.macdSignal ?? 0);
  const bollingerPosition = getBollingerPosition(
    currentPrice,
    technicals.bollingerUpper ?? 0,
    technicals.bollingerLower ?? 0
  );

  const institutionalPercent = useMemo(() => {
    if (!rec?.institutionalActivity) return 0;
    // Frontend-only approximation; real value should come from backend when available
    return Math.min(40 + (rec.confidenceScore || 0) / 3, 90);
  }, [rec]);

  if (loading || !stock) {
    return <div className="h-72 bg-white/5 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      {/* Top header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{stock.name}</h1>
            <span className="px-2 py-0.5 rounded-full border border-white/10 text-xs text-gray-300">
              {stock.symbol}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
              {stock.sector}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2 min-w-[240px]">
          <div className="flex items-end gap-3">
            <div>
              <div className="text-2xl font-semibold">{formatPrice(currentPrice)}</div>
              <div
                className={`text-xs ${
                  changePct > 0
                    ? 'text-emerald-400'
                    : changePct < 0
                    ? 'text-red-400'
                    : 'text-gray-300'
                }`}
              >
                {formatPercent(changePct)} today
              </div>
            </div>
            {rec && (
              <div className="px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-2 border border-white/10">
                <span className={`px-2 py-0.5 rounded-full ${getSignalColor(rec.signal)}`}>
                  {getSignalLabel(rec.signal)}
                </span>
                <span className="text-gray-300">{rec.confidenceScore.toFixed(0)}% confidence</span>
              </div>
            )}
          </div>
          <button
            onClick={handleToggleWatchlist}
            disabled={savingWatchlist}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-white/10 text-xs hover:border-accent/70 disabled:opacity-60"
          >
            {inWatchlist ? (
              <>
                <HeartOff className="h-3.5 w-3.5" />
                <span>Remove from watchlist</span>
              </>
            ) : (
              <>
                <Heart className="h-3.5 w-3.5" />
                <span>Add to watchlist</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <div className="w-full lg:w-2/3 min-w-0">
          <PriceChart prices={prices} />
          <VolumeChart prices={prices} />
          <IndicatorChart prices={prices} indicators={technicals as TechnicalIndicators} />
        </div>

        <div className="w-full lg:w-1/3 min-w-0 flex flex-col gap-3">
          {/* Tabs */}
          <div className="bg-[#050B12] border border-white/10 rounded-xl">
            <div className="flex text-xs border-b border-white/10">
              {[
                { id: 'technical', label: 'Technical' },
                { id: 'fundamental', label: 'Fundamental' },
                { id: 'institutional', label: 'Institutional' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as any)}
                  className={`flex-1 px-3 py-2 text-center border-b-2 text-[11px] font-medium transition-colors ${
                    tab === t.id
                      ? 'border-accent text-accent'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-3 space-y-3 text-xs">
              {tab === 'technical' && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">RSI</span>
                      <span className="font-semibold">{(technicals.rsi ?? 0).toFixed(1)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500"
                        style={{ width: `${Math.min(100, Math.max(0, technicals.rsi ?? 0))}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {rsiStatus === 'Oversold' && 'Oversold - Potential buy opportunity.'}
                      {rsiStatus === 'Neutral' && 'Neutral momentum zone.'}
                      {rsiStatus === 'Overbought' && 'Overbought - Risk of pullback.'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-400">MACD signal</span>
                      <span className="font-semibold">{macdSignal} crossover</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {macdSignal === 'Bullish' && 'MACD above signal line - positive momentum.'}
                      {macdSignal === 'Bearish' && 'MACD below signal line - negative momentum.'}
                      {macdSignal === 'Neutral' && 'MACD and signal line are balanced.'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Moving averages</span>
                      <span className="font-semibold">
                        MA50 {formatPrice(technicals.ma50 ?? currentPrice)} · MA200 {formatPrice(
                          technicals.ma200 ?? currentPrice
                        )}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {currentPrice >= (technicals.ma50 ?? currentPrice) &&
                      currentPrice >= (technicals.ma200 ?? currentPrice)
                        ? 'Price above MA50 and MA200 - Uptrend.'
                        : 'Price below key moving averages - Weak momentum.'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Bollinger Bands</span>
                      <span className="font-semibold">{bollingerPosition} band zone</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {bollingerPosition === 'Lower' &&
                        'Price near lower band - potential support and value zone.'}
                      {bollingerPosition === 'Middle' &&
                        'Price around middle band - within normal volatility range.'}
                      {bollingerPosition === 'Upper' &&
                        'Price near upper band - stretched move, watch for reversal.'}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Technical score</span>
                      <span className="text-lg font-semibold">{(rec?.technicalScore ?? 0).toFixed(0)}</span>
                    </div>
                    <div className="relative h-16 flex items-center justify-center">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs text-gray-400">Composite score</span>
                      </div>
                      <svg viewBox="0 0 36 36" className="w-16 h-16">
                        <path
                          className="text-white/10"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          fill="none"
                          d="M18 2a16 16 0 1 1-0.01 0z"
                        />
                        <path
                          className="text-accent"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={`${(rec?.technicalScore ?? 0) * 1.13}, 113`}
                          d="M18 2a16 16 0 1 1-0.01 0z"
                        />
                      </svg>
                    </div>
                  </div>
                </>
              )}

              {tab === 'fundamental' && (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-400">P/E Ratio</span>
                      <span className="font-semibold">{(fundamentals.pe ?? 0).toFixed(1)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${Math.min(100, (fundamentals.pe ?? 0) * 3)}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Sector average: {(fundamentals.sectorAvgPE ?? 0).toFixed(1)}
                    </div>
                  </div>

                  <div className="flex justify-between text-xs">
                    <div className="space-y-1">
                      <div className="text-gray-400">EPS</div>
                      <div
                        className={`font-semibold ${
                          (fundamentals.eps ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {(fundamentals.eps ?? 0).toFixed(2)}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-gray-400">Dividend yield</div>
                      <div className="font-semibold">
                        {formatPercent(fundamentals.dividendYield ?? 0)}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        {fundamentals.dividendYield &&
                        fundamentals.sectorAvgPE &&
                        fundamentals.dividendYield > fundamentals.sectorAvgPE
                          ? 'Above sector average'
                          : 'Around sector average'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Book value vs. price</span>
                      <span className="font-semibold">
                        BV {formatPrice(fundamentals.bookValue ?? 0)}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {fundamentals.bookValue &&
                      fundamentals.bookValue > 0 &&
                      currentPrice < fundamentals.bookValue
                        ? 'Trades below book value - potential value play.'
                        : 'Trades above book value - market pricing in growth.'}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Fundamental score</span>
                      <span className="text-lg font-semibold">{(rec?.fundamentalScore ?? 0).toFixed(0)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400"
                        style={{ width: `${Math.min(100, rec?.fundamentalScore ?? 0)}%` }}
                      />
                    </div>
                  </div>
                </>
              )}

              {tab === 'institutional' && (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Institutional activity</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          rec?.institutionalActivity
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                            : 'bg-slate-800 text-slate-200 border border-slate-600/60'
                        }`}
                      >
                        {rec?.institutionalActivity ? 'Detected' : 'Not detected'}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      We scan recent floorsheet data and broker codes to infer whether strong institutional flows are
                      present in this counter.
                    </div>
                  </div>

                  <div className="space-y-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">% of volume from institutions (est.)</span>
                      <span className="font-semibold">{formatPercent(institutionalPercent)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.min(100, institutionalPercent)}%` }}
                      />
                    </div>
                  </div>

                  {rec?.generatedAt && (
                    <div className="space-y-1 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Last institutional signal</span>
                        <span className="font-semibold">{formatDate(rec.generatedAt)}</span>
                      </div>
                    </div>
                  )}

                  <div className="mt-2 text-[11px] text-amber-300/90 bg-amber-900/20 border border-amber-500/30 rounded-lg px-2 py-1.5">
                    Significant institutional accumulation may precede larger moves. Use this alongside technical and
                    fundamental context before taking any position.
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Recommendation summary card */}
          {rec && (
            <div className="bg-[#050B12] border border-white/10 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Recommendation</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getSignalColor(rec.signal)}`}
                >
                  {getSignalLabel(rec.signal)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-gray-300">
                <span>Current: {formatPrice(rec.currentPrice)}</span>
                <span>Target: {formatPrice(rec.targetPrice)}</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-gray-400">
                  <span>Confidence</span>
                  <span>{rec.confidenceScore.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full bg-accent"
                    style={{ width: `${Math.min(100, rec.confidenceScore)}%` }}
                  />
                </div>
              </div>
              <p className="text-[11px] text-gray-300 line-clamp-4">{rec.reasoning}</p>
              <div className="text-[10px] text-gray-500 mt-1">
                Generated {formatDate(rec.generatedAt)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom recommendation detail full width */}
      {rec && (
        <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3 text-xs mt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="font-semibold text-sm">Full recommendation</div>
              <div className="text-[11px] text-gray-400">
                Combined view of technicals, fundamentals and institutional flows.
              </div>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-gray-300">
              <span>Technical: {(rec.technicalScore ?? 0).toFixed(0)}</span>
              <span>Fundamental: {(rec.fundamentalScore ?? 0).toFixed(0)}</span>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500"
              style={{ width: `${Math.min(100, rec.confidenceScore)}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-200 whitespace-pre-line">{rec.reasoning}</p>
        </div>
      )}

      <InstitutionalAlert symbol={stock.symbol} />
    </div>
  );
};

export default StockDetail;
