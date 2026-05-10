"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSectorStocks = exports.getAllSectors = void 0;
const Stock_1 = require("../models/Stock");
const StockPrice_1 = require("../models/StockPrice");
const fundamentalAnalysis_1 = require("../services/fundamentalAnalysis");
const getAllSectors = async (_req, res) => {
    try {
        const sectors = await Stock_1.Stock.aggregate([
            { $group: { _id: '$sector', stockCount: { $sum: 1 } } },
        ]);
        const sectorSummaries = [];
        for (const s of sectors) {
            const sectorName = s._id;
            const sectorStocks = await Stock_1.Stock.find({ sector: sectorName }).lean();
            const symbols = sectorStocks.map((st) => st.symbol);
            const latestPrices = await StockPrice_1.StockPrice.aggregate([
                { $match: { symbol: { $in: symbols } } },
                { $sort: { date: -1 } },
                { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
            ]);
            const docs = latestPrices.map((p) => p.doc);
            let totalPe = 0;
            let peCount = 0;
            let totalMarketCap = 0;
            for (const stock of sectorStocks) {
                const fundamentals = await (0, fundamentalAnalysis_1.analyzeFundamentals)(stock.symbol);
                totalPe += fundamentals.pe;
                peCount += 1;
                const latest = docs.find((d) => d.symbol === stock.symbol);
                if (latest && stock.listedShares) {
                    totalMarketCap += latest.close * stock.listedShares;
                }
            }
            const avgPE = peCount ? totalPe / peCount : 0;
            const sectorChangePercent = docs.length > 0
                ? docs.reduce((sum, d) => sum + (d.percentChange || 0), 0) /
                    docs.length
                : 0;
            const topDoc = docs.sort((a, b) => (b.percentChange || 0) - (a.percentChange || 0))[0];
            const topStock = topDoc && sectorStocks.find((st) => st.symbol === topDoc.symbol);
            sectorSummaries.push({
                name: sectorName,
                stockCount: s.stockCount,
                avgPE,
                topStock,
                sectorChangePercent,
                totalMarketCap,
            });
        }
        return res.json(sectorSummaries);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get sectors' });
    }
};
exports.getAllSectors = getAllSectors;
const getSectorStocks = async (req, res) => {
    try {
        const { sector } = req.params;
        const stocks = await Stock_1.Stock.find({ sector }).lean();
        const symbols = stocks.map((s) => s.symbol);
        const latestPrices = await StockPrice_1.StockPrice.aggregate([
            { $match: { symbol: { $in: symbols } } },
            { $sort: { date: -1 } },
            { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
        ]);
        const priceMap = new Map(latestPrices.map((p) => [p._id, p.doc]));
        const data = stocks.map((s) => ({
            ...s,
            latestPrice: priceMap.get(s.symbol) || null,
        }));
        return res.json(data);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: 'Failed to get sector stocks',
        });
    }
};
exports.getSectorStocks = getSectorStocks;
