import { BaseRepository } from './BaseRepository';
import { Watchlist, IWatchlist } from '../models/Watchlist';

/**
 * Watchlist Repository
 * Handles all database operations related to watchlists
 */
export class WatchlistRepository extends BaseRepository<IWatchlist> {
  constructor() {
    super(Watchlist);
  }

  /**
   * Get all symbols in user's watchlist
   */
  async getSymbols(userId: string): Promise<string[]> {
    const items = await this.findAll({ userId });
    return items.map((item) => item.symbol);
  }

  /**
   * Check if symbol is in watchlist
   */
  async isInWatchlist(userId: string, symbol: string): Promise<boolean> {
    const item = await this.findOne({
      userId,
      symbol: symbol.toUpperCase(),
    });
    return item !== null;
  }

  /**
   * Add symbol to watchlist
   */
  async addSymbol(userId: string, symbol: string): Promise<IWatchlist> {
    const normalizedSymbol = symbol.toUpperCase();
    return this.model.findOneAndUpdate(
      { userId, symbol: normalizedSymbol },
      { userId, symbol: normalizedSymbol },
      { upsert: true, new: true }
    );
  }

  /**
   * Remove symbol from watchlist
   */
  async removeSymbol(userId: string, symbol: string): Promise<boolean> {
    return this.delete({
      userId,
      symbol: symbol.toUpperCase(),
    });
  }

  /**
   * Get watchlist count for user
   */
  async getWatchlistCount(userId: string): Promise<number> {
    return this.count({ userId });
  }

  /**
   * Clear entire watchlist for user
   */
  async clearWatchlist(userId: string): Promise<number> {
    return this.deleteMany({ userId });
  }

  /**
   * Get all watchlist entries for user
   */
  async getUserWatchlist(userId: string): Promise<IWatchlist[]> {
    return this.findAll({ userId });
  }
}
