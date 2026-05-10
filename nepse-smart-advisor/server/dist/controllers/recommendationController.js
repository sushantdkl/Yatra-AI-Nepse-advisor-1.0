"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshRecommendations = exports.getInstitutionalSignals = exports.getSectorRecommendations = exports.getRecommendationBySymbol = exports.getTopRecommendations = exports.getAllRecommendations = void 0;
const Recommendation_1 = require("../models/Recommendation");
const recommendationEngine_1 = require("../services/recommendationEngine");
const getAllRecommendations = async (req, res) => {
    try {
        const { signal, sector, minConfidence = '0', sortBy } = req.query;
        const filter = { isActive: true };
        if (signal)
            filter.signal = signal;
        if (sector)
            filter.sector = sector;
        const minConf = Number(minConfidence) || 0;
        filter.confidenceScore = { $gte: minConf };
        const sort = { confidenceScore: -1 };
        if (sortBy === 'sector') {
            sort.sector = 1;
        }
        const recs = await Recommendation_1.Recommendation.find(filter).sort(sort).lean();
        return res.json(recs);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get recommendations' });
    }
};
exports.getAllRecommendations = getAllRecommendations;
const getTopRecommendations = async (_req, res) => {
    try {
        const recs = await Recommendation_1.Recommendation.find({
            isActive: true,
            signal: { $in: ['BUY', 'STRONG_BUY'] },
        })
            .sort({ confidenceScore: -1 })
            .limit(10)
            .lean();
        return res.json(recs);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get top recommendations' });
    }
};
exports.getTopRecommendations = getTopRecommendations;
const getRecommendationBySymbol = async (req, res) => {
    try {
        const { symbol } = req.params;
        let rec = await Recommendation_1.Recommendation.findOne({ symbol, isActive: true })
            .sort({ generatedAt: -1 })
            .lean();
        if (!rec) {
            const generated = await (0, recommendationEngine_1.generateRecommendation)(symbol);
            rec = generated.toObject ? generated.toObject() : generated;
        }
        return res.json(rec);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get recommendation' });
    }
};
exports.getRecommendationBySymbol = getRecommendationBySymbol;
const getSectorRecommendations = async (req, res) => {
    try {
        const { sector } = req.params;
        const recs = await Recommendation_1.Recommendation.find({
            sector,
            isActive: true,
        })
            .sort({ confidenceScore: -1 })
            .lean();
        return res.json(recs);
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to get sector recommendations' });
    }
};
exports.getSectorRecommendations = getSectorRecommendations;
const getInstitutionalSignals = async (_req, res) => {
    try {
        const recs = await Recommendation_1.Recommendation.find({
            institutionalActivity: true,
            isActive: true,
        })
            .sort({ confidenceScore: -1 })
            .lean();
        return res.json(recs);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: 'Failed to get institutional signals',
        });
    }
};
exports.getInstitutionalSignals = getInstitutionalSignals;
const refreshRecommendations = async (_req, res) => {
    try {
        await (0, recommendationEngine_1.generateAllRecommendations)();
        return res.json({
            success: true,
            message: 'Recommendations refreshed',
        });
    }
    catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ success: false, message: 'Failed to refresh recommendations' });
    }
};
exports.refreshRecommendations = refreshRecommendations;
