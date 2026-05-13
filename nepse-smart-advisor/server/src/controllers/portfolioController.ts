import { Request, Response } from 'express';
import { getPortfolioPerformance, getPortfolioSummary } from '../services/portfolioService';

const getUserId = (req: Request): string | undefined =>
  (req.query.userId as string | undefined) || (req.body?.userId as string | undefined);

const getDisplayName = (req: Request): string | undefined =>
  (req.query.displayName as string | undefined) || (req.body?.displayName as string | undefined);

export const getPortfolio = async (req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: await getPortfolioSummary(getUserId(req), getDisplayName(req)),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load portfolio',
    });
  }
};

export const getPerformance = async (req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: await getPortfolioPerformance(getUserId(req), getDisplayName(req)),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load portfolio performance',
    });
  }
};
