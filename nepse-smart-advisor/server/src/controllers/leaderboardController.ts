import { Request, Response } from 'express';
import { getLeaderboard } from '../services/leaderboardService';

export const leaderboard = async (req: Request, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 25, 100));
    return res.json({
      success: true,
      data: await getLeaderboard(req.query.competitionId as string | undefined, limit),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load leaderboard',
    });
  }
};
