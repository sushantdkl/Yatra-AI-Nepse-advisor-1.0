import { Request, Response } from 'express';
import { getMarketNews } from '../services/newsService';

export const getNews = async (_req: Request, res: Response) => {
  try {
    const result = await getMarketNews();
    return res.json({
      success: true,
      data: result.items,
      source: result.source,
      provider: result.provider,
      isLive: result.source === 'live',
      lastUpdated: result.lastUpdated,
      timestamp: result.lastUpdated,
      message: result.message,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      data: [],
      source: 'unavailable',
      provider: 'none',
      isLive: false,
      lastUpdated: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      message: 'News is unavailable',
      error: error?.message,
    });
  }
};
