import { Request, Response } from 'express';
import { Watchlist } from '../models/Watchlist';
import { StockPrice } from '../models/StockPrice';

// Default user ID for non-authenticated version
const DEFAULT_USER_ID = 'default-user';

export const getWatchlist = async (req: Request, res: Response) => {
  try {
    const userId = DEFAULT_USER_ID;
    const items = await Watchlist.find({ userId });
    const symbols = items.map((i) => i.symbol);

    const prices = await StockPrice.aggregate([
      { $match: { symbol: { $in: symbols } } },
      { $sort: { date: -1 } },
      { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
    ]);

    res.json({ symbols, prices });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to get watchlist' });
  }
};

export const addToWatchlist = async (req: Request, res: Response) => {
  try {
    const userId = DEFAULT_USER_ID;
    const { symbol } = req.body;
    const item = await Watchlist.findOneAndUpdate(
      { userId, symbol },
      {},
      { upsert: true, new: true }
    );
    res.json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add to watchlist' });
  }
};

export const removeFromWatchlist = async (req: Request, res: Response) => {
  try {
    const userId = DEFAULT_USER_ID;
    const { symbol } = req.params;
    await Watchlist.findOneAndDelete({ userId, symbol });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to remove from watchlist' });
  }
};
