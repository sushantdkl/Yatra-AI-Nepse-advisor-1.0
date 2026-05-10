"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WatchlistRepository = void 0;
const BaseRepository_1 = require("./BaseRepository");
const Watchlist_1 = require("../models/Watchlist");
/**
 * Watchlist Repository
 * Handles all database operations related to watchlists
 */
class WatchlistRepository extends BaseRepository_1.BaseRepository {
    constructor() {
        super(Watchlist_1.Watchlist);
    }
    /**
     * Get all symbols in user's watchlist
     */
    async getSymbols(userId) {
        const items = await this.findAll({ userId });
        return items.map((item) => item.symbol);
    }
    /**
     * Check if symbol is in watchlist
     */
    async isInWatchlist(userId, symbol) {
        const item = await this.findOne({
            userId,
            symbol: symbol.toUpperCase(),
        });
        return item !== null;
    }
    /**
     * Add symbol to watchlist
     */
    async addSymbol(userId, symbol) {
        const normalizedSymbol = symbol.toUpperCase();
        return this.model.findOneAndUpdate({ userId, symbol: normalizedSymbol }, { userId, symbol: normalizedSymbol }, { upsert: true, new: true });
    }
    /**
     * Remove symbol from watchlist
     */
    async removeSymbol(userId, symbol) {
        return this.delete({
            userId,
            symbol: symbol.toUpperCase(),
        });
    }
    /**
     * Get watchlist count for user
     */
    async getWatchlistCount(userId) {
        return this.count({ userId });
    }
    /**
     * Clear entire watchlist for user
     */
    async clearWatchlist(userId) {
        return this.deleteMany({ userId });
    }
    /**
     * Get all watchlist entries for user
     */
    async getUserWatchlist(userId) {
        return this.findAll({ userId });
    }
}
exports.WatchlistRepository = WatchlistRepository;
