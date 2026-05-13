import { Request, Response } from 'express';
import { buyStock, getTradeHistory, sellStock } from '../services/tradingService';

const getUserId = (req: Request): string | undefined =>
  (req.body?.userId as string | undefined) || (req.query.userId as string | undefined);

const getDisplayName = (req: Request): string | undefined =>
  (req.body?.displayName as string | undefined) || (req.query.displayName as string | undefined);

export const buy = async (req: Request, res: Response) => {
  try {
    const result = await buyStock({
      userId: getUserId(req),
      displayName: getDisplayName(req),
      symbol: req.body.symbol,
      quantity: Number(req.body.quantity),
    });
    return res.status(201).json(result);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Buy order failed',
    });
  }
};

export const sell = async (req: Request, res: Response) => {
  try {
    const result = await sellStock({
      userId: getUserId(req),
      displayName: getDisplayName(req),
      symbol: req.body.symbol,
      quantity: Number(req.body.quantity),
    });
    return res.status(201).json(result);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Sell order failed',
    });
  }
};

export const history = async (req: Request, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 100, 500));
    const trades = await getTradeHistory(getUserId(req), limit);
    return res.json({
      success: true,
      data: trades,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load trade history',
    });
  }
};
