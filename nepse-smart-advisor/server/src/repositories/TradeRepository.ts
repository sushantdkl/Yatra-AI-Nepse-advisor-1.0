import { BaseRepository } from './BaseRepository';
import { Trade, ITrade } from '../models/Trade';

export class TradeRepository extends BaseRepository<ITrade> {
  constructor() {
    super(Trade);
  }

  async findByUser(userId: string, limit = 100): Promise<ITrade[]> {
    return this.model.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean() as unknown as ITrade[];
  }

  async countByUser(userId: string): Promise<number> {
    return this.model.countDocuments({ userId });
  }
}
