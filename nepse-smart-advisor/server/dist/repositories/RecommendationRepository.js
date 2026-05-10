"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecommendationRepository = void 0;
const BaseRepository_1 = require("./BaseRepository");
const Recommendation_1 = require("../models/Recommendation");
/**
 * Recommendation Repository
 * Handles all database operations related to recommendations
 */
class RecommendationRepository extends BaseRepository_1.BaseRepository {
    constructor() {
        super(Recommendation_1.Recommendation);
    }
    /**
     * Get recommendation for a symbol
     */
    async getBySymbol(symbol) {
        return this.findOne({ symbol: symbol.toUpperCase() });
    }
    /**
     * Get top N recommendations
     */
    async getTopRecommendations(limit = 10, action) {
        const filter = action ? { action } : {};
        return this.model
            .find(filter)
            .sort({ confidence: -1 })
            .limit(limit)
            .lean();
    }
    /**
     * Get recommendations by action (BUY, SELL, HOLD)
     */
    async getByAction(action) {
        return this.findAll({ action });
    }
    /**
     * Get recommendations by sector
     */
    async getBySector(sector) {
        // This would require a join with Stock collection
        return this.model.aggregate([
            {
                $lookup: {
                    from: 'stocks',
                    localField: 'symbol',
                    foreignField: 'symbol',
                    as: 'stock',
                },
            },
            {
                $match: {
                    'stock.sector': sector,
                },
            },
            { $replaceRoot: { newRoot: '$$ROOT' } },
        ]);
    }
    /**
     * Get recommendations by confidence level
     */
    async getByConfidenceRange(minConfidence, maxConfidence = 100) {
        return this.findAll({
            confidence: { $gte: minConfidence, $lte: maxConfidence },
        });
    }
    /**
     * Get high confidence recommendations (>= 70)
     */
    async getHighConfidenceRecommendations() {
        return this.getByConfidenceRange(70);
    }
    /**
     * Update recommendation for symbol
     */
    async updateBySymbol(symbol, data) {
        return this.update({ symbol: symbol.toUpperCase() }, data, { new: true });
    }
    /**
     * Get average scores by sector
     */
    async getAverageScoresBySymbol() {
        return this.model.aggregate([
            {
                $group: {
                    _id: '$symbol',
                    avgConfidence: { $avg: '$confidence' },
                },
            },
            {
                $project: {
                    symbol: '$_id',
                    avgConfidence: 1,
                    _id: 0,
                },
            },
            { $sort: { avgConfidence: -1 } },
        ]);
    }
    /**
     * Get count by action
     */
    async getCountByAction() {
        return this.model.aggregate([
            {
                $group: {
                    _id: '$action',
                    count: { $sum: 1 },
                },
            },
            {
                $project: {
                    action: '$_id',
                    count: 1,
                    _id: 0,
                },
            },
        ]);
    }
    /**
     * Delete recommendation by symbol
     */
    async deleteBySymbol(symbol) {
        return this.delete({ symbol: symbol.toUpperCase() });
    }
}
exports.RecommendationRepository = RecommendationRepository;
