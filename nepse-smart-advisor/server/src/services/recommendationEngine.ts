import { Stock } from '../models/Stock';
import { Recommendation, Signal } from '../models/Recommendation';
import { StockPrice } from '../models/StockPrice';
import { generateTechnicalScore } from './technicalAnalysis';
import { generateFundamentalScore, analyzeFundamentals } from './fundamentalAnalysis';
import { detectInstitutionalBuying, generateInstitutionalAlert } from './institutionalDetector';
import { NormalizedMarketStock } from '../types/marketData';
import {
  getReliableStockBySymbol,
  getReliableStockList,
  getStockHistoryFromMarketData,
} from './marketDataService';

const mapScoreToSignal = (score: number): Signal => {
  if (score >= 90) return 'STRONG_BUY';
  if (score >= 75) return 'BUY';
  if (score >= 50) return 'HOLD';
  if (score >= 35) return 'SELL';
  return 'STRONG_SELL';
};

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

const toFinite = (value: unknown, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const mapRuleSignal = (changePercent: number, volatility: number, volume: number): Signal => {
  if (volatility >= 7) return 'WATCH';
  if (changePercent >= 5) return 'STRONG_BUY';
  if (changePercent >= 1.25 && volume > 0) return 'BUY';
  if (changePercent <= -5) return 'STRONG_SELL';
  if (changePercent <= -1.25) return 'SELL';
  return volume > 0 ? 'HOLD' : 'WATCH';
};

const buildInsightTitle = (signal: Signal, changePercent: number, volatility: number, volume: number) => {
  if (volatility >= 7) return 'High volatility';
  if (signal === 'STRONG_BUY' || signal === 'BUY') return 'Bullish momentum';
  if (signal === 'STRONG_SELL' || signal === 'SELL') return 'Bearish pressure';
  if (volume <= 0) return 'Low volume caution';
  if (Math.abs(changePercent) <= 0.25) return 'Neutral movement';
  return 'Watchlist alert';
};

const buildRuleBasedRecommendation = async (
  symbol: string,
  row?: NormalizedMarketStock | null,
  stockDoc?: any
) => {
  const upperSymbol = symbol.toUpperCase();
  let quote = row || null;

  if (!quote) {
    const marketQuote = await getReliableStockBySymbol(upperSymbol).catch(() => null);
    quote = marketQuote?.data || null;
  }

  const history = row ? null : await getStockHistoryFromMarketData(upperSymbol).catch(() => null);
  const historyRows = Array.isArray(history?.data) ? history.data : [];
  const recent = historyRows.slice(-12);
  const volatility =
    recent.length > 1
      ? recent.reduce((sum, point) => sum + Math.abs(toFinite(point.changePercent)), 0) / recent.length
      : Math.abs(toFinite(quote?.changePercent));

  const currentPrice = toFinite(quote?.ltp, toFinite(stockDoc?.currentPrice));
  const changePercent = toFinite(quote?.changePercent);
  const volume = toFinite(quote?.volume);
  const previousClose = toFinite(quote?.previousClose, currentPrice - toFinite(quote?.change));
  const sector = stockDoc?.sector || quote?.sector || 'Others';
  const signal = mapRuleSignal(changePercent, volatility, volume);
  const momentumScore = clamp(50 + changePercent * 6);
  const volumeScore = volume > 0 ? clamp(45 + Math.log10(volume + 1) * 8) : 38;
  const technicalScore = clamp(momentumScore * 0.7 + volumeScore * 0.3);
  const fundamentalScore = await generateFundamentalScore(upperSymbol).catch(() => {
    if (sector.toLowerCase().includes('bank')) return 62;
    if (sector.toLowerCase().includes('hydro')) return 54;
    if (sector.toLowerCase().includes('insurance')) return 58;
    return 50;
  });
  const confidenceScore = clamp(technicalScore * 0.65 + fundamentalScore * 0.25 + (volume > 0 ? 8 : 0));
  const riskScore = clamp(35 + volatility * 7 + (volume <= 0 ? 15 : 0) - Math.max(changePercent, 0));
  const targetMultiplier =
    signal === 'STRONG_BUY' || signal === 'BUY'
      ? 1 + clamp(confidenceScore, 35, 85) / 1000
      : signal === 'SELL' || signal === 'STRONG_SELL'
      ? 0.96
      : 1.03;
  const insightTitle = buildInsightTitle(signal, changePercent, volatility, volume);
  const factors = [
    `Daily move ${changePercent.toFixed(2)}%`,
    volume > 0 ? `Volume ${volume.toLocaleString('en-IN')}` : 'Volume unavailable',
    `Volatility ${volatility.toFixed(2)}%`,
    previousClose > 0 ? `Previous close Rs. ${previousClose.toFixed(2)}` : 'Previous close unavailable',
  ];

  return {
    _id: `ai-${upperSymbol}`,
    symbol: upperSymbol,
    sector,
    signal,
    confidenceScore,
    currentPrice,
    targetPrice: currentPrice ? currentPrice * targetMultiplier : 0,
    riskScore,
    technicalScore,
    fundamentalScore,
    institutionalActivity: false,
    indicators: {
      currentVolume: volume,
      ma50: recent.length ? recent.reduce((sum, point) => sum + point.close, 0) / recent.length : currentPrice,
    },
    fundamentals: await analyzeFundamentals(upperSymbol).catch(() => ({
      pe: 0,
      eps: 0,
      dividendYield: 0,
      bookValue: 0,
      sectorAvgPE: 0,
    })),
    reasoning: `${insightTitle}: Yatra's local AI fallback reads ${upperSymbol} as ${signal.replace(
      '_',
      ' '
    )} from current market movement, volume participation, volatility, and sector context. ${factors.join(
      '; '
    )}. Educational insight only. Not financial advice.`,
    insightTitle,
    factors,
    disclaimer: 'Educational insight only. Not financial advice.',
    anomalyDetected: volatility >= 7,
    anomalyDescription: volatility >= 7 ? 'Large intraday move detected from live market data.' : undefined,
    generatedAt: new Date(),
    isActive: true,
  };
};

export const generateRuleBasedRecommendation = buildRuleBasedRecommendation;

export const generateRuleBasedRecommendations = async (limit = 80) => {
  const market = await getReliableStockList({});
  const rows = market.rows
    .filter((stock) => (stock.currentPrice || stock.latestPrice?.close || 0) > 0)
    .sort((a, b) => Math.abs(b.percentChange || 0) - Math.abs(a.percentChange || 0))
    .slice(0, limit);

  return Promise.all(
    rows.map((stock) =>
      buildRuleBasedRecommendation(stock.symbol, {
        symbol: stock.symbol,
        companyName: stock.name || stock.symbol,
        sector: stock.sector || 'Others',
        ltp: stock.currentPrice || stock.latestPrice?.close || 0,
        open: stock.latestPrice?.open || stock.currentPrice || 0,
        high: stock.latestPrice?.high || stock.currentPrice || 0,
        low: stock.latestPrice?.low || stock.currentPrice || 0,
        turnover: stock.latestPrice?.turnover || 0,
        volume: stock.volume || stock.latestPrice?.volume || 0,
        lastUpdated: stock.latestPrice?.date || new Date().toISOString(),
        change: stock.priceChange || stock.latestPrice?.priceChange || 0,
        changePercent: stock.percentChange || stock.latestPrice?.percentChange || 0,
        previousClose: stock.latestPrice?.close
          ? stock.latestPrice.close - (stock.priceChange || stock.latestPrice?.priceChange || 0)
          : undefined,
        openPrice: stock.latestPrice?.open || stock.currentPrice || 0,
        highPrice: stock.latestPrice?.high || stock.currentPrice || 0,
        lowPrice: stock.latestPrice?.low || stock.currentPrice || 0,
        lastUpdatedPrice: stock.currentPrice || stock.latestPrice?.close || 0,
        closingPrice: stock.latestPrice?.close || stock.currentPrice || 0,
        totalVolume: stock.volume || stock.latestPrice?.volume || 0,
        totalTradedValue: stock.latestPrice?.turnover || 0,
        provider: market.provider,
        source: market.source,
      })
    )
  );
};

export const generateRecommendation = async (symbol: string) => {
  const stock = await Stock.findOne({ symbol }).lean();
  if (!stock) return buildRuleBasedRecommendation(symbol);

  const prices = await StockPrice.find({ symbol }).sort({ date: 1 }).lean();
  if (!prices.length) return buildRuleBasedRecommendation(symbol, null, stock);

  const latest = prices[prices.length - 1];

  const technicalScore = await generateTechnicalScore(symbol);
  const fundamentalScore = await generateFundamentalScore(symbol);
  const institutionalData = await detectInstitutionalBuying(symbol, new Date());
  const institutionalBonus = institutionalData.detected ? 15 : 0;

  let confidenceScore = technicalScore * 0.5 + fundamentalScore * 0.35 + institutionalBonus;
  confidenceScore = Math.max(0, Math.min(100, confidenceScore));

  const signal = mapScoreToSignal(confidenceScore);
  const fundamentals = await analyzeFundamentals(symbol);
  const institutionalMessage = await generateInstitutionalAlert(symbol);
  const recentPrices = prices.slice(-10);
  const averageMove =
    recentPrices.reduce((sum, price) => sum + Math.abs(price.percentChange || 0), 0) /
    Math.max(1, recentPrices.length);
  const riskScore = Math.max(0, Math.min(100, 100 - confidenceScore + averageMove * 4));

  const reasoning = `Signal: ${signal}. Technical score ${technicalScore.toFixed(
    1
  )}, fundamental score ${fundamentalScore.toFixed(1)}, institutional activity ${
    institutionalData.detected ? 'present' : 'absent'
  }. Risk score ${riskScore.toFixed(1)} reflects confidence and recent volatility. ${institutionalMessage}`.trim();

  const rec = await Recommendation.findOneAndUpdate(
    { symbol },
    {
      symbol,
      sector: stock.sector,
      signal,
      confidenceScore,
      currentPrice: latest.close || 0,
      targetPrice: latest.close ? latest.close * 1.1 : 0,
      riskScore,
      technicalScore,
      fundamentalScore,
      institutionalActivity: institutionalData.detected,
      indicators: {},
      fundamentals,
      reasoning,
      generatedAt: new Date(),
      isActive: true,
    },
    { upsert: true, new: true }
  );

  return rec;
};

export const generateAllRecommendations = async () => {
  const stocks = await Stock.find({ isActive: true }).lean();
  for (const s of stocks) {
    try {
      await generateRecommendation(s.symbol);
    } catch (err) {
      console.error('Failed to generate recommendation for', s.symbol, err);
    }
  }
};
