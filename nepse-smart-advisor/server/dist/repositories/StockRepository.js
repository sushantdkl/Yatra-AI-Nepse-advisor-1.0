"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockRepository = void 0;
const BaseRepository_1 = require("./BaseRepository");
const Stock_1 = require("../models/Stock");
/**
 * Stock Repository
 * Handles all database operations related to stocks
 */
class StockRepository extends BaseRepository_1.BaseRepository {
    constructor() {
        super(Stock_1.Stock);
    }
    /**
     * Find stock by symbol
     */
    async findBySymbol(symbol) {
        return this.findOne({ symbol: symbol.toUpperCase() });
    }
    /**
     * Get all stocks in a sector
     */
    async findBySector(sector) {
        return this.findAll({ sector: sector.toLowerCase() });
    }
    /**
     * Get top stocks by market cap
     */
    async findTopByMarketCap(limit = 10) {
        return this.model
            .find()
            .sort({ marketCap: -1 })
            .limit(limit)
            .lean();
    }
    /**
     * Search stocks by name or symbol
     */
    async search(query) {
        const searchRegex = { $regex: query, $options: 'i' };
        return this.findAll({
            $or: [{ name: searchRegex }, { symbol: searchRegex }],
        });
    }
    /**
     * Get all unique sectors
     */
    async getAllSectors() {
        return this.model.distinct('sector');
    }
    /**
     * Get stocks count by sector
     */
    async getStockCountBySector() {
        return this.model.aggregate([
            {
                $group: {
                    _id: '$sector',
                    count: { $sum: 1 },
                },
            },
            {
                $project: {
                    sector: '$_id',
                    count: 1,
                    _id: 0,
                },
            },
        ]);
    }
}
exports.StockRepository = StockRepository;
