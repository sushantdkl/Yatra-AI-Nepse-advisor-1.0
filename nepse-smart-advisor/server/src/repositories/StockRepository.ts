import { BaseRepository } from './BaseRepository';
import { Stock, IStock } from '../models/Stock';

/**
 * Stock Repository
 * Handles all database operations related to stocks
 */
export class StockRepository extends BaseRepository<IStock> {
  constructor() {
    super(Stock);
  }

  /**
   * Find stock by symbol
   */
  async findBySymbol(symbol: string): Promise<IStock | null> {
    return this.findOne({ symbol: symbol.toUpperCase() });
  }

  /**
   * Get all stocks in a sector
   */
  async findBySector(sector: string): Promise<IStock[]> {
    return this.findAll({ sector: sector.toLowerCase() });
  }

  /**
   * Get top stocks by market cap
   */
  async findTopByMarketCap(limit: number = 10): Promise<IStock[]> {
    return this.model
      .find()
      .sort({ marketCap: -1 })
      .limit(limit)
      .lean() as unknown as IStock[];
  }

  /**
   * Search stocks by name or symbol
   */
  async search(query: string): Promise<IStock[]> {
    const searchRegex = { $regex: query, $options: 'i' };
    return this.findAll({
      $or: [{ name: searchRegex }, { symbol: searchRegex }],
    });
  }

  /**
   * Get all unique sectors
   */
  async getAllSectors(): Promise<string[]> {
    return this.model.distinct('sector');
  }

  /**
   * Get stocks count by sector
   */
  async getStockCountBySector(): Promise<
    { sector: string; count: number }[]
  > {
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
    ]) as unknown as { sector: string; count: number }[];
  }
}
