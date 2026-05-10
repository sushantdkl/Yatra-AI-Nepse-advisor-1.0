"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stock = void 0;
const mongoose_1 = require("mongoose");
const StockSchema = new mongoose_1.Schema({
    symbol: { type: String, unique: true, required: true, uppercase: true },
    name: { type: String, required: true },
    sector: {
        type: String,
        enum: [
            'Banking',
            'Hydropower',
            'Insurance',
            'Finance',
            'Microfinance',
            'Manufacturing',
            'Hotels',
            'Trading',
            'Other',
        ],
        required: true,
    },
    listedShares: { type: Number },
    paidUpValue: { type: Number, default: 100 },
    marketCap: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
}, { timestamps: true });
exports.Stock = (0, mongoose_1.model)('Stock', StockSchema);
