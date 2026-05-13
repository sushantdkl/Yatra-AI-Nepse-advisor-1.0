import { BaseRepository } from './BaseRepository';
import { StockPrice, IStockPrice } from '../models/StockPrice';

/**
 * StockPrice Repository
 * Handles all database operations related to stock prices
 */
export class StockPriceRepository extends BaseRepository<IStockPrice> {
  constructor() {
    super(StockPrice);
  }

  /**
   * Get latest price for a symbol
   */
  async getLatestPrice(symbol: string): Promise<IStockPrice | null> {
    return this.model
      .findOne({ symbol: symbol.toUpperCase() })
      .sort({ date: -1 })
      .lean() as unknown as IStockPrice | null;
  }

  /**
   * Get price history for a symbol
   */
  async getPriceHistory(
    symbol: string,
    days: number = 30
  ): Promise<IStockPrice[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.model
      .find({
        symbol: symbol.toUpperCase(),
        date: { $gte: cutoffDate },
      })
      .sort({ date: 1 })
      .lean() as unknown as IStockPrice[];
  }

  /**
   * Get latest prices for multiple symbols
   */
  async getLatestPrices(symbols: string[]): Promise<IStockPrice[]> {
    const upperSymbols = symbols.map((s) => s.toUpperCase());
    return this.model.aggregate([
      { $match: { symbol: { $in: upperSymbols } } },
      { $sort: { date: -1 } },
      {
        $group: {
          _id: '$symbol',
          doc: { $first: '$$ROOT' },
        },
      },
      { $replaceRoot: { newRoot: '$doc' } },
    ]) as unknown as IStockPrice[];
  }

  /**
   * Get OHLC data for a symbol
   */
  async getOHLC(symbol: string, days: number = 30): Promise<IStockPrice[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.model
      .find({
        symbol: symbol.toUpperCase(),
        date: { $gte: cutoffDate },
      })
      .select('date open high low close volume')
      .sort({ date: 1 })
      .lean() as unknown as IStockPrice[];
  }

  /**
   * Get price change for a symbol
   */
  async getPriceChange(symbol: string, days: number = 1): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const prices = await this.model
      .find({
        symbol: symbol.toUpperCase(),
        date: { $gte: cutoffDate },
      })
      .sort({ date: 1 })
      .limit(2)
      .lean();

    if (prices.length < 2) return 0;
    const oldPrice = prices[0].close;
    const newPrice = prices[prices.length - 1].close;
    return ((newPrice - oldPrice) / oldPrice) * 100;
  }

  /**
   * Get volume statistics for a symbol
   */
  async getVolumeStats(symbol: string, days: number = 30): Promise<any> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.model.aggregate([
      {
        $match: {
          symbol: symbol.toUpperCase(),
          date: { $gte: cutoffDate },
        },
      },
      {
        $group: {
          _id: null,
          avgVolume: { $avg: '$volume' },
          maxVolume: { $max: '$volume' },
          minVolume: { $min: '$volume' },
          totalVolume: { $sum: '$volume' },
        },
      },
    ]);
  }
}
