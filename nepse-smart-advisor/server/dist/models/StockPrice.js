"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockPrice = void 0;
const mongoose_1 = require("mongoose");
const StockPriceSchema = new mongoose_1.Schema({
    symbol: { type: String, required: true, ref: 'Stock' },
    date: { type: Date, required: true },
    open: { type: Number },
    high: { type: Number },
    low: { type: Number },
    close: { type: Number, required: true },
    volume: { type: Number, default: 0 },
    turnover: { type: Number, default: 0 },
    transactions: { type: Number, default: 0 },
    prevClose: { type: Number },
    priceChange: { type: Number, default: 0 },
    percentChange: { type: Number, default: 0 },
});
StockPriceSchema.index({ symbol: 1, date: 1 }, { unique: true });
exports.StockPrice = (0, mongoose_1.model)('StockPrice', StockPriceSchema);
