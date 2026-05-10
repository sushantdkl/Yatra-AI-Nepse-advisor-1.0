"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockPriceRepository = void 0;
const BaseRepository_1 = require("./BaseRepository");
const StockPrice_1 = require("../models/StockPrice");
/**
 * StockPrice Repository
 * Handles all database operations related to stock prices
 */
class StockPriceRepository extends BaseRepository_1.BaseRepository {
    constructor() {
        super(StockPrice_1.StockPrice);
    }
    /**
     * Get latest price for a symbol
     */
    async getLatestPrice(symbol) {
        return this.model
            .findOne({ symbol: symbol.toUpperCase() })
            .sort({ date: -1 })
            .lean();
    }
    /**
     * Get price history for a symbol
     */
    async getPriceHistory(symbol, days = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        return this.model
            .find({
            symbol: symbol.toUpperCase(),
            date: { $gte: cutoffDate },
        })
            .sort({ date: 1 })
            .lean();
    }
    /**
     * Get latest prices for multiple symbols
     */
    async getLatestPrices(symbols) {
        const upperSymbols = symbols.map((s) => s.toUpperCase());
        return this.model.aggregate([
            { $match: { symbol: { $in: upperSymbols } } },
            { $sort: { date: -1 } },
            {
                $group: {
                    _id: '$symbol',
                    doc: { $first: '$$ROOT' },
                },
            },
            { $replaceRoot: { newRoot: '$doc' } },
        ]);
    }
    /**
     * Get OHLC data for a symbol
     */
    async getOHLC(symbol, days = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        return this.model
            .find({
            symbol: symbol.toUpperCase(),
            date: { $gte: cutoffDate },
        })
            .select('date open high low close volume')
            .sort({ date: 1 })
            .lean();
    }
    /**
     * Get price change for a symbol
     */
    async getPriceChange(symbol, days = 1) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        const prices = await this.model
            .find({
            symbol: symbol.toUpperCase(),
            date: { $gte: cutoffDate },
        })
            .sort({ date: 1 })
            .limit(2)
            .lean();
        if (prices.length < 2)
            return 0;
        const oldPrice = prices[0].close;
        const newPrice = prices[prices.length - 1].close;
        return ((newPrice - oldPrice) / oldPrice) * 100;
    }
    /**
     * Get volume statistics for a symbol
     */
    async getVolumeStats(symbol, days = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        return this.model.aggregate([
            {
                $match: {
                    symbol: symbol.toUpperCase(),
                    date: { $gte: cutoffDate },
                },
            },
            {
                $group: {
                    _id: null,
                    avgVolume: { $avg: '$volume' },
                    maxVolume: { $max: '$volume' },
                    minVolume: { $min: '$volume' },
                    totalVolume: { $sum: '$volume' },
                },
            },
        ]);
    }
}
exports.StockPriceRepository = StockPriceRepository;
