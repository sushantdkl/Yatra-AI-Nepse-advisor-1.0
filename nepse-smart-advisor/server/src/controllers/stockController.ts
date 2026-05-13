import { Request, Response } from 'express';
import { Stock } from '../models/Stock';
import { StockPrice } from '../models/StockPrice';
import { Recommendation } from '../models/Recommendation';
import { Floorsheet } from '../models/Floorsheet';
import {
  buildMarketOverview,
  getReliableStockBySymbol,
  getReliableStockList,
  getStockHistoryFromMarketData,
  rowToStockDto,
} from '../services/marketDataService';
import {
  calculateRSI,
  calculateMACD,
  calculateBollingerBands,
  calculateSMA,
  calculateVolumeMA,
  generateTechnicalScore,
} from '../services/technicalAnalysis';
import { analyzeFundamentals, generateFundamentalScore } from '../services/fundamentalAnalysis';

const unavailableResponse = <T>(data: T, message: string, error?: unknown) => ({
  success: false,
  data,
  source: 'unavailable',
  provider: 'none',
  isLive: false,
  timestamp: new Date().toISOString(),
  lastUpdated: new Date().toISOString(),
  message,
  error: error instanceof Error ? error.message : undefined,
});

export const getAllStocks = async (req: Request, res: Response) => {
  try {
    const { sector, search, sortBy, page = '1', limit } = req.query as Record<
      string,
      string
    >;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const marketStocks = await getReliableStockList({
      sector,
      search,
      sortBy,
    });
    const total = marketStocks.rows.length;
    const limitNum = limit ? Math.max(parseInt(limit, 10) || total, 1) : total;
    const skip = (pageNum - 1) * limitNum;
    const data = marketStocks.rows.slice(skip, skip + limitNum);

    return res.json({
      success: true,
      page: pageNum,
      limit: limitNum,
      total,
      data,
      source: marketStocks.source,
      provider: marketStocks.provider,
      isLive: Boolean(marketStocks.isLive),
      timestamp: marketStocks.timestamp,
      lastUpdated: marketStocks.lastUpdated,
      kathmanduTime: marketStocks.kathmanduTime,
      message: marketStocks.message || 'Stocks loaded from market data service',
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json(unavailableResponse([], 'Failed to get stocks', err));
  }
};

export const getStockBySymbol = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    const marketStock = await getReliableStockBySymbol(upperSymbol).catch(() => null);
    const stock = await Stock.findOne({ symbol: upperSymbol }).lean();
    if (!stock) {
      const fallbackStock = marketStock?.data ? rowToStockDto(marketStock.data) : null;
      if (!fallbackStock) {
        return res
          .status(404)
          .json(unavailableResponse(null, 'Stock not found'));
      }

      return res.json({
        success: true,
        data: {
          stock: fallbackStock,
          latestPrice: fallbackStock.latestPrice,
          recommendation: null,
        },
        stock: fallbackStock,
        latestPrice: fallbackStock.latestPrice,
        recommendation: null,
        source: marketStock?.source || 'unavailable',
        provider: marketStock?.provider || 'none',
        isLive: Boolean(marketStock?.isLive),
        timestamp: marketStock?.timestamp || new Date().toISOString(),
        lastUpdated: marketStock?.lastUpdated,
        kathmanduTime: marketStock?.kathmanduTime,
        message: marketStock?.message || `${upperSymbol} loaded from market data service`,
      });
    }

    const latestPrice = await StockPrice.findOne({ symbol: upperSymbol })
      .sort({ date: -1 })
      .lean();

    const recommendation = await Recommendation.findOne({
      symbol: upperSymbol,
      isActive: true,
    })
      .sort({ generatedAt: -1 })
      .lean();

    const source = marketStock?.source || 'cached';
    const provider = String(marketStock?.provider || 'mongo_cache');
    const isLive = Boolean(marketStock?.isLive);
    const kathmanduTime = marketStock?.kathmanduTime;
    const currentPrice = marketStock?.data?.ltp || latestPrice?.close || 0;

    const payload = {
      stock: {
        ...stock,
        currentPrice,
        priceChange: marketStock?.data?.change ?? (stock as any).priceChange,
        percentChange: marketStock?.data?.changePercent ?? (stock as any).percentChange,
        volume: marketStock?.data?.volume ?? (stock as any).volume,
      },
      latestPrice: marketStock?.data
        ? {
            symbol: upperSymbol,
            date: marketStock.data.lastUpdated || new Date().toISOString(),
            open: marketStock.data.open,
            high: marketStock.data.high,
            low: marketStock.data.low,
            close: marketStock.data.ltp,
            volume: marketStock.data.volume,
            turnover: marketStock.data.turnover,
            priceChange: marketStock.data.change,
            percentChange: marketStock.data.changePercent,
          }
        : latestPrice,
      recommendation,
    };

    return res.json({
      success: true,
      data: payload,
      stock: payload.stock,
      latestPrice: payload.latestPrice,
      recommendation,
      source,
      provider,
      isLive,
      timestamp: marketStock?.timestamp || new Date().toISOString(),
      lastUpdated: marketStock?.lastUpdated || latestPrice?.date?.toISOString?.() || new Date().toISOString(),
      kathmanduTime,
      message: `${upperSymbol} loaded from ${provider}`,
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json(unavailableResponse(null, 'Failed to get stock', err));
  }
};

export const getStockPrices = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    const marketHistory = await getStockHistoryFromMarketData(upperSymbol);
    return res.json({
      success: marketHistory.success,
      data: marketHistory.data || [],
      source: marketHistory.source,
      provider: marketHistory.provider,
      isLive: false,
      timestamp: marketHistory.timestamp,
      lastUpdated: marketHistory.lastUpdated,
      kathmanduTime: marketHistory.kathmanduTime,
      message: marketHistory.message || 'No cached price history is available yet',
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json(unavailableResponse([], 'Failed to get prices', err));
  }
};

export const getTechnicals = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const prices = await StockPrice.find({ symbol }).sort({ date: 1 }).lean();

    if (prices.length === 0) {
      return res.json({
        rsi: 50,
        macd: 0,
        macdSignal: 0,
        ma50: 0,
        ma200: 0,
        bollingerBands: { upper: 0, middle: 0, lower: 0 },
        volumeMA: 0,
        technicalScore: 50,
      });
    }

    const closes = prices.map((p) => p.close);
    const volumes = prices.map((p) => p.volume ?? 0);

    const rsi = calculateRSI(closes);
    const macd = calculateMACD(closes);
    const ma50 = calculateSMA(closes, 50);
    const ma200 = calculateSMA(closes, 200);
    const bollingerBands = calculateBollingerBands(closes);
    const volumeMA = calculateVolumeMA(volumes, 20);
    const technicalScore = await generateTechnicalScore(symbol);

    return res.json({
      rsi,
      macd,
      ma50,
      ma200,
      bollingerBands,
      volumeMA,
      technicalScore,
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get technicals' });
  }
};

export const getFundamentals = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const fundamentals = await analyzeFundamentals(symbol);
    const fundamentalScore = await generateFundamentalScore(symbol);

    return res.json({ fundamentals, fundamentalScore });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get fundamentals' });
  }
};

export const getFloorsheet = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const sheets = await Floorsheet.find({ symbol }).sort({ date: -1 }).limit(50);
    res.json(sheets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to get floorsheet' });
  }
};

const isMarketOpenNowNPT = (): boolean => {
  const nowUtc = new Date();
  const offsetMinutes = 5 * 60 + 45; // NPT UTC+5:45
  const nptMillis = nowUtc.getTime() + offsetMinutes * 60 * 1000;
  const npt = new Date(nptMillis);

  const day = npt.getUTCDay(); // 0=Sun .. 6=Sat
  const hour = npt.getUTCHours();
  const minute = npt.getUTCMinutes();

  const isWeekday = day >= 1 && day <= 5;
  const afterOpen = hour > 11 || (hour === 11 && minute >= 0);
  const beforeClose = hour < 15 || (hour === 15 && minute === 0);

  return isWeekday && afterOpen && beforeClose;
};

export const getMarketOverview = async (_req: Request, res: Response) => {
  try {
    const overview = await buildMarketOverview();
    return res.json(overview);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get overview' });
  }
};
