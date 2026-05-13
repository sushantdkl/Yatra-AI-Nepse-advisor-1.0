import { BaseRepository } from './BaseRepository';
import { Competition, ICompetition } from '../models/Competition';

export class CompetitionRepository extends BaseRepository<ICompetition> {
  constructor() {
    super(Competition);
  }

  async listActive(): Promise<ICompetition[]> {
    return this.model.find({ status: { $in: ['draft', 'active'] } }).sort({ startsAt: -1 }).lean() as unknown as ICompetition[];
  }
}
