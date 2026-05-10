"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMarketOverview = exports.getFloorsheet = exports.getFundamentals = exports.getTechnicals = exports.getStockPrices = exports.getStockBySymbol = exports.getAllStocks = void 0;
const Stock_1 = require("../models/Stock");
const StockPrice_1 = require("../models/StockPrice");
const Recommendation_1 = require("../models/Recommendation");
const technicalAnalysis_1 = require("../services/technicalAnalysis");
const fundamentalAnalysis_1 = require("../services/fundamentalAnalysis");
const getAllStocks = async (req, res) => {
    try {
        const { sector, search, page = '1', limit = '20' } = req.query;
        const query = { isActive: true };
        if (sector)
            query.sector = sector;
        if (search) {
            const regex = new RegExp(search, 'i');
            query.$or = [{ symbol: regex }, { name: regex }];
        }
        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.max(parseInt(limit, 10) || 20, 1);
        const skip = (pageNum - 1) * limitNum;
        const [stocks, total] = await Promise.all([
            Stock_1.Stock.find(query).sort({ symbol: 1 }).skip(skip).limit(limitNum).lean(),
            Stock_1.Stock.countDocuments(query),
        ]);
        const symbols = stocks.map((s) => s.symbol);
        const latestPrices = await StockPrice_1.StockPrice.aggregate([
            { $match: { symbol: { $in: symbols } } },
            { $sort: { date: -1 } },
            { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
        ]);
        const priceMap = new Map(latestPrices.map((p) => [p._id, p.doc]));
        const data = stocks.map((s) => {
            const latest = priceMap.get(s.symbol);
            return {
                ...s,
                latestPrice: latest
                    ? {
                        close: latest.close,
                        percentChange: latest.percentChange,
                        volume: latest.volume,
                        turnover: latest.turnover,
                    }
                    : null,
            };
        });
        return res.json({ page: pageNum, limit: limitNum, total, data });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get stocks' });
    }
};
exports.getAllStocks = getAllStocks;
const getStockBySymbol = async (req, res) => {
    try {
        const { symbol } = req.params;
        const stock = await Stock_1.Stock.findOne({ symbol }).lean();
        if (!stock) {
            return res
                .status(404)
                .json({ success: false, message: 'Stock not found' });
        }
        const latestPrice = await StockPrice_1.StockPrice.findOne({ symbol })
            .sort({ date: -1 })
            .lean();
        const recommendation = await Recommendation_1.Recommendation.findOne({
            symbol,
            isActive: true,
        })
            .sort({ generatedAt: -1 })
            .lean();
        return res.json({ stock, latestPrice, recommendation });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get stock' });
    }
};
exports.getStockBySymbol = getStockBySymbol;
const getStockPrices = async (req, res) => {
    try {
        const { symbol } = req.params;
        const daysParam = Number(req.query.days || 30);
        const days = Math.max(1, Math.min(daysParam, 365));
        const prices = await StockPrice_1.StockPrice.find({ symbol })
            .sort({ date: -1 })
            .limit(days)
            .lean();
        if (!prices.length) {
            return res
                .status(404)
                .json({ success: false, message: 'No price data available for symbol' });
        }
        // Return in chronological order for charting
        prices.reverse();
        return res.json(prices);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get prices' });
    }
};
exports.getStockPrices = getStockPrices;
const getTechnicals = async (req, res) => {
    try {
        const { symbol } = req.params;
        const prices = await StockPrice_1.StockPrice.find({ symbol }).sort({ date: 1 }).lean();
        if (prices.length === 0) {
            return res
                .status(404)
                .json({ success: false, message: 'No price data for symbol' });
        }
        const closes = prices.map((p) => p.close);
        const volumes = prices.map((p) => p.volume ?? 0);
        const rsi = (0, technicalAnalysis_1.calculateRSI)(closes);
        const macd = (0, technicalAnalysis_1.calculateMACD)(closes);
        const ma50 = (0, technicalAnalysis_1.calculateSMA)(closes, 50);
        const ma200 = (0, technicalAnalysis_1.calculateSMA)(closes, 200);
        const bollingerBands = (0, technicalAnalysis_1.calculateBollingerBands)(closes);
        const volumeMA = (0, technicalAnalysis_1.calculateVolumeMA)(volumes, 20);
        const technicalScore = await (0, technicalAnalysis_1.generateTechnicalScore)(symbol);
        return res.json({
            rsi,
            macd,
            ma50,
            ma200,
            bollingerBands,
            volumeMA,
            technicalScore,
        });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get technicals' });
    }
};
exports.getTechnicals = getTechnicals;
const getFundamentals = async (req, res) => {
    try {
        const { symbol } = req.params;
        const fundamentals = await (0, fundamentalAnalysis_1.analyzeFundamentals)(symbol);
        const fundamentalScore = await (0, fundamentalAnalysis_1.generateFundamentalScore)(symbol);
        return res.json({ fundamentals, fundamentalScore });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get fundamentals' });
    }
};
exports.getFundamentals = getFundamentals;
const getFloorsheet = async (req, res) => {
    try {
        const { symbol } = req.params;
        const sheets = await Floorsheet.find({ symbol }).sort({ date: -1 }).limit(50);
        res.json(sheets);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to get floorsheet' });
    }
};
exports.getFloorsheet = getFloorsheet;
const isMarketOpenNowNPT = () => {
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
const getMarketOverview = async (_req, res) => {
    try {
        const latestPrices = await StockPrice_1.StockPrice.aggregate([
            { $sort: { date: -1 } },
            { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
        ]);
        if (!latestPrices.length) {
            return res.json({
                nepseIndex: 0,
                indexChange: 0,
                indexChangePercent: 0,
                totalVolume: 0,
                totalTurnover: 0,
                totalTransactions: 0,
                advancers: 0,
                decliners: 0,
                unchanged: 0,
                topGainers: [],
                topLosers: [],
                mostActive: [],
                isMarketOpen: isMarketOpenNowNPT(),
            });
        }
        const docs = latestPrices.map((p) => p.doc);
        const baseIndex = 2000;
        const avgChange = docs.reduce((sum, d) => sum + (d.percentChange || 0), 0) / docs.length;
        const nepseIndex = baseIndex * (1 + avgChange / 100);
        const indexChange = nepseIndex - baseIndex;
        const indexChangePercent = (indexChange / baseIndex) * 100;
        const totalVolume = docs.reduce((sum, d) => sum + (d.volume || 0), 0);
        const totalTurnover = docs.reduce((sum, d) => sum + (d.turnover || 0), 0);
        const totalTransactions = docs.reduce((sum, d) => sum + (d.transactions || 0), 0);
        const advancers = docs.filter((d) => (d.percentChange || 0) > 0).length;
        const decliners = docs.filter((d) => (d.percentChange || 0) < 0).length;
        const unchanged = docs.length - advancers - decliners;
        const sortedByChangeDesc = [...docs].sort((a, b) => (b.percentChange || 0) - (a.percentChange || 0));
        const sortedByChangeAsc = [...docs].sort((a, b) => (a.percentChange || 0) - (b.percentChange || 0));
        const sortedByTurnoverDesc = [...docs].sort((a, b) => (b.turnover || 0) - (a.turnover || 0));
        const topGainers = sortedByChangeDesc.slice(0, 5);
        const topLosers = sortedByChangeAsc.slice(0, 5);
        const mostActive = sortedByTurnoverDesc.slice(0, 5);
        return res.json({
            nepseIndex,
            indexChange,
            indexChangePercent,
            totalVolume,
            totalTurnover,
            totalTransactions,
            advancers,
            decliners,
            unchanged,
            topGainers,
            topLosers,
            mostActive,
            isMarketOpen: isMarketOpenNowNPT(),
        });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get overview' });
    }
};
exports.getMarketOverview = getMarketOverview;
