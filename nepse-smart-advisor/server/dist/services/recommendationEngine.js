"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAllRecommendations = exports.generateRecommendation = void 0;
const Stock_1 = require("../models/Stock");
const Recommendation_1 = require("../models/Recommendation");
const StockPrice_1 = require("../models/StockPrice");
const technicalAnalysis_1 = require("./technicalAnalysis");
const fundamentalAnalysis_1 = require("./fundamentalAnalysis");
const institutionalDetector_1 = require("./institutionalDetector");
const mapScoreToSignal = (score) => {
    if (score >= 90)
        return 'STRONG_BUY';
    if (score >= 75)
        return 'BUY';
    if (score >= 50)
        return 'HOLD';
    if (score >= 35)
        return 'SELL';
    return 'STRONG_SELL';
};
const generateRecommendation = async (symbol) => {
    const stock = await Stock_1.Stock.findOne({ symbol }).lean();
    if (!stock)
        throw new Error('Stock not found');
    const prices = await StockPrice_1.StockPrice.find({ symbol }).sort({ date: 1 }).lean();
    if (!prices.length)
        throw new Error('No price data for symbol');
    const latest = prices[prices.length - 1];
    const technicalScore = await (0, technicalAnalysis_1.generateTechnicalScore)(symbol);
    const fundamentalScore = await (0, fundamentalAnalysis_1.generateFundamentalScore)(symbol);
    const institutionalData = await (0, institutionalDetector_1.detectInstitutionalBuying)(symbol, new Date());
    const institutionalBonus = institutionalData.detected ? 15 : 0;
    let confidenceScore = technicalScore * 0.5 + fundamentalScore * 0.35 + institutionalBonus;
    confidenceScore = Math.max(0, Math.min(100, confidenceScore));
    const signal = mapScoreToSignal(confidenceScore);
    const fundamentals = await (0, fundamentalAnalysis_1.analyzeFundamentals)(symbol);
    const institutionalMessage = await (0, institutionalDetector_1.generateInstitutionalAlert)(symbol);
    const reasoning = `Signal: ${signal}. Technical score ${technicalScore.toFixed(1)}, fundamental score ${fundamentalScore.toFixed(1)}, institutional activity ${institutionalData.detected ? 'present' : 'absent'}. ${institutionalMessage}`.trim();
    const rec = await Recommendation_1.Recommendation.findOneAndUpdate({ symbol }, {
        symbol,
        sector: stock.sector,
        signal,
        confidenceScore,
        currentPrice: latest.close || 0,
        targetPrice: latest.close ? latest.close * 1.1 : 0,
        technicalScore,
        fundamentalScore,
        institutionalActivity: institutionalData.detected,
        indicators: {},
        fundamentals,
        reasoning,
        generatedAt: new Date(),
        isActive: true,
    }, { upsert: true, new: true });
    return rec;
};
exports.generateRecommendation = generateRecommendation;
const generateAllRecommendations = async () => {
    const stocks = await Stock_1.Stock.find({ isActive: true }).lean();
    for (const s of stocks) {
        try {
            await (0, exports.generateRecommendation)(s.symbol);
        }
        catch (err) {
            console.error('Failed to generate recommendation for', s.symbol, err);
        }
    }
};
exports.generateAllRecommendations = generateAllRecommendations;
