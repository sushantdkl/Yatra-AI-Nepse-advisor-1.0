import { BaseRepository } from './BaseRepository';
import { Recommendation, IRecommendation } from '../models/Recommendation';

/**
 * Recommendation Repository
 * Handles all database operations related to recommendations
 */
export class RecommendationRepository extends BaseRepository<IRecommendation> {
  constructor() {
    super(Recommendation);
  }

  /**
   * Get recommendation for a symbol
   */
  async getBySymbol(symbol: string): Promise<IRecommendation | null> {
    return this.findOne({ symbol: symbol.toUpperCase() });
  }

  /**
   * Get top N recommendations
   */
  async getTopRecommendations(
    limit: number = 10,
    action?: string
  ): Promise<IRecommendation[]> {
    const filter = action ? { action } : {};
    return this.model
      .find(filter)
      .sort({ confidence: -1 })
      .limit(limit)
      .lean() as unknown as IRecommendation[];
  }

  /**
   * Get recommendations by action (BUY, SELL, HOLD)
   */
  async getByAction(action: 'BUY' | 'SELL' | 'HOLD'): Promise<
    IRecommendation[]
  > {
    return this.findAll({ action });
  }

  /**
   * Get recommendations by sector
   */
  async getBySector(sector: string): Promise<IRecommendation[]> {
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
  async getByConfidenceRange(
    minConfidence: number,
    maxConfidence: number = 100
  ): Promise<IRecommendation[]> {
    return this.findAll({
      confidence: { $gte: minConfidence, $lte: maxConfidence },
    });
  }

  /**
   * Get high confidence recommendations (>= 70)
   */
  async getHighConfidenceRecommendations(): Promise<IRecommendation[]> {
    return this.getByConfidenceRange(70);
  }

  /**
   * Update recommendation for symbol
   */
  async updateBySymbol(
    symbol: string,
    data: Partial<IRecommendation>
  ): Promise<IRecommendation | null> {
    return this.update(
      { symbol: symbol.toUpperCase() },
      data,
      { new: true }
    );
  }

  /**
   * Get average scores by sector
   */
  async getAverageScoresBySymbol(): Promise<
    { symbol: string; avgConfidence: number }[]
  > {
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
  async getCountByAction(): Promise<
    { action: string; count: number }[]
  > {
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
  async deleteBySymbol(symbol: string): Promise<boolean> {
    return this.delete({ symbol: symbol.toUpperCase() });
  }
}
