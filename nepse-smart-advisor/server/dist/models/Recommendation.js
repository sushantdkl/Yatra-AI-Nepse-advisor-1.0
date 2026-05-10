"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Recommendation = void 0;
const mongoose_1 = require("mongoose");
const RecommendationSchema = new mongoose_1.Schema({
    symbol: { type: String, required: true, index: true },
    sector: { type: String },
    signal: {
        type: String,
        enum: ['STRONG_BUY', 'BUY', 'HOLD', 'SELL', 'STRONG_SELL'],
        required: true,
    },
    confidenceScore: { type: Number, min: 0, max: 100 },
    currentPrice: { type: Number },
    targetPrice: { type: Number },
    technicalScore: { type: Number },
    fundamentalScore: { type: Number },
    institutionalActivity: { type: Boolean, default: false },
    indicators: {
        rsi: { type: Number },
        macd: { type: Number },
        macdSignal: { type: Number },
        ma50: { type: Number },
        ma200: { type: Number },
        bollingerUpper: { type: Number },
        bollingerLower: { type: Number },
        volumeMA: { type: Number },
        currentVolume: { type: Number },
    },
    fundamentals: {
        pe: { type: Number },
        eps: { type: Number },
        dividendYield: { type: Number },
        bookValue: { type: Number },
        sectorAvgPE: { type: Number },
    },
    reasoning: { type: String },
    anomalyDetected: { type: Boolean, default: false },
    anomalyDescription: { type: String },
    generatedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
});
RecommendationSchema.index({ symbol: 1, generatedAt: -1 });
exports.Recommendation = (0, mongoose_1.model)('Recommendation', RecommendationSchema);
