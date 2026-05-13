import { Competition } from '../models/Competition';
import { CompetitionCreateDTO } from '../dtos/tradingDTO';
import { resolveTradingUser } from './portfolioService';
import { getLeaderboard } from './leaderboardService';

const defaultCompetition = {
  name: 'Yatra V2 Practice League',
  description: 'A demo NPR 1,000,000 virtual trading challenge for Yatra learners.',
  status: 'active' as const,
  startingBalance: 1_000_000,
  startsAt: new Date(),
};

export const listCompetitions = async () => {
  const count = await Competition.countDocuments();
  if (count === 0) {
    await Competition.create(defaultCompetition);
  }

  const competitions = await Competition.find({}).sort({ startsAt: -1 }).lean();
  const withStats = await Promise.all(
    competitions.map(async (competition) => {
      const leaderboard = await getLeaderboard(competition._id.toString(), 3);
      return {
        ...competition,
        participantCount: competition.participants.length,
        leaderboardPreview: leaderboard,
      };
    })
  );

  return withStats;
};

export const createCompetition = async (payload: CompetitionCreateDTO) => {
  const startingBalance =
    Number.isFinite(Number(payload.startingBalance)) && Number(payload.startingBalance) > 0
      ? Number(payload.startingBalance)
      : 1_000_000;

  return Competition.create({
    name: payload.name,
    description: payload.description,
    startingBalance,
    startsAt: payload.startsAt ? new Date(payload.startsAt) : new Date(),
    endsAt: payload.endsAt ? new Date(payload.endsAt) : undefined,
    status: 'active',
  });
};

export const joinCompetition = async (
  id: string,
  userId?: string,
  displayName?: string
) => {
  const trader = resolveTradingUser(userId, displayName);
  const competition = await Competition.findById(id);
  if (!competition) {
    throw new Error('Competition not found');
  }

  const alreadyJoined = competition.participants.some(
    (participant) => participant.userId === trader.userId
  );
  if (!alreadyJoined) {
    competition.participants.push({
      userId: trader.userId,
      displayName: trader.displayName,
      joinedAt: new Date(),
    });
    await competition.save();
  }

  return competition;
};
