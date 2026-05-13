import { Competition } from '../models/Competition';
import { Portfolio } from '../models/Portfolio';
import { Trade } from '../models/Trade';
import { getPortfolioSummary } from './portfolioService';

export const getLeaderboard = async (competitionId?: string, limit = 25) => {
  let userIds: string[] | null = null;
  if (competitionId) {
    const competition = await Competition.findById(competitionId).lean();
    userIds = competition?.participants.map((participant) => participant.userId) || [];
  }

  const portfolioFilter = userIds ? { userId: { $in: userIds } } : {};
  const portfolios = await Portfolio.find(portfolioFilter).lean();
  const rows = await Promise.all(
    portfolios.map(async (portfolio) => {
      const summary = await getPortfolioSummary(portfolio.userId, portfolio.displayName);
      const tradeCount = await Trade.countDocuments({ userId: portfolio.userId });

      return {
        userId: portfolio.userId,
        displayName: portfolio.displayName,
        totalValue: summary.totalValue,
        balance: summary.balance,
        holdingsValue: summary.holdingsValue,
        realizedProfitLoss: summary.realizedProfitLoss,
        unrealizedProfitLoss: summary.unrealizedProfitLoss,
        totalProfitLoss: summary.totalProfitLoss,
        totalProfitLossPercent: summary.totalProfitLossPercent,
        tradeCount,
      };
    })
  );

  return rows
    .sort((a, b) => b.totalProfitLossPercent - a.totalProfitLossPercent)
    .slice(0, limit)
    .map((row, index) => ({
      rank: index + 1,
      ...row,
    }));
};
