import { BaseRepository } from './BaseRepository';
import { Portfolio, IPortfolio } from '../models/Portfolio';

export class PortfolioRepository extends BaseRepository<IPortfolio> {
  constructor() {
    super(Portfolio);
  }

  async findByUser(userId: string): Promise<IPortfolio | null> {
    return this.model.findOne({ userId });
  }

  async findAllPortfolios(): Promise<IPortfolio[]> {
    return this.model.find({}).lean() as unknown as IPortfolio[];
  }
}
