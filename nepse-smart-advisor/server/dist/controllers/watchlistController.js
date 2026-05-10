"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeFromWatchlist = exports.addToWatchlist = exports.getWatchlist = void 0;
const Watchlist_1 = require("../models/Watchlist");
const StockPrice_1 = require("../models/StockPrice");
// Default user ID for non-authenticated version
const DEFAULT_USER_ID = 'default-user';
const getWatchlist = async (req, res) => {
    try {
        const userId = DEFAULT_USER_ID;
        const items = await Watchlist_1.Watchlist.find({ userId });
        const symbols = items.map((i) => i.symbol);
        const prices = await StockPrice_1.StockPrice.aggregate([
            { $match: { symbol: { $in: symbols } } },
            { $sort: { date: -1 } },
            { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
        ]);
        res.json({ symbols, prices });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to get watchlist' });
    }
};
exports.getWatchlist = getWatchlist;
const addToWatchlist = async (req, res) => {
    try {
        const userId = DEFAULT_USER_ID;
        const { symbol } = req.body;
        const item = await Watchlist_1.Watchlist.findOneAndUpdate({ userId, symbol }, {}, { upsert: true, new: true });
        res.json(item);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to add to watchlist' });
    }
};
exports.addToWatchlist = addToWatchlist;
const removeFromWatchlist = async (req, res) => {
    try {
        const userId = DEFAULT_USER_ID;
        const { symbol } = req.params;
        await Watchlist_1.Watchlist.findOneAndDelete({ userId, symbol });
        res.json({ success: true });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to remove from watchlist' });
    }
};
exports.removeFromWatchlist = removeFromWatchlist;
