"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Watchlist = void 0;
const mongoose_1 = require("mongoose");
const WatchlistSchema = new mongoose_1.Schema({
    userId: { type: String, required: true },
    symbol: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
    alertsEnabled: { type: Boolean, default: true },
    targetBuyPrice: { type: Number },
    targetSellPrice: { type: Number },
});
WatchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true });
exports.Watchlist = (0, mongoose_1.model)('Watchlist', WatchlistSchema);
