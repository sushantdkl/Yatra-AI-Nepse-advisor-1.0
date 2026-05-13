import { Request, Response } from 'express';
import {
  clearCache,
  getApiStatus,
  getNepseCompanyList,
  getNepseHealth,
  getNepseIndex,
  getNepseLiveMarket,
  getNepsePriceVolume,
  getNepseSummary,
  getNepseTopGainers,
  getNepseTopLosers,
  getNepseTopTurnovers,
  getStockSuggestions,
  validateStockSymbol,
} from '../services/nepseService';

export const getHealth = async (_req: Request, res: Response) => {
  res.json(await getNepseHealth());
};

export const getSummary = async (_req: Request, res: Response) => {
  res.json(await getNepseSummary());
};

export const getLiveMarket = async (_req: Request, res: Response) => {
  res.json(await getNepseLiveMarket());
};

export const getPriceVolume = async (_req: Request, res: Response) => {
  res.json(await getNepsePriceVolume());
};

export const getTopGainers = async (_req: Request, res: Response) => {
  res.json(await getNepseTopGainers());
};

export const getTopLosers = async (_req: Request, res: Response) => {
  res.json(await getNepseTopLosers());
};

export const getTopTurnovers = async (_req: Request, res: Response) => {
  res.json(await getNepseTopTurnovers());
};

export const getCompanies = async (_req: Request, res: Response) => {
  res.json(await getNepseCompanyList());
};

export const getIndex = async (_req: Request, res: Response) => {
  res.json(await getNepseIndex());
};

export const validateSymbol = async (req: Request, res: Response) => {
  const { symbol } = req.params;
  if (!symbol) {
    return res.status(400).json({
      success: false,
      data: null,
      error: 'Symbol parameter required',
      source: 'unavailable',
      provider: 'none',
      isLive: false,
      timestamp: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      message: 'Symbol parameter required',
    });
  }

  return res.json(await validateStockSymbol(symbol));
};

export const getSuggestions = async (req: Request, res: Response) => {
  const { symbol } = req.params;
  if (!symbol) {
    return res.status(400).json({
      success: false,
      data: null,
      error: 'Symbol parameter required',
      source: 'unavailable',
      provider: 'none',
      isLive: false,
      timestamp: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      message: 'Symbol parameter required',
    });
  }

  return res.json(await getStockSuggestions(symbol));
};

export const getStatus = async (_req: Request, res: Response) => {
  res.json(getApiStatus());
};

export const clearCacheEndpoint = async (_req: Request, res: Response) => {
  await clearCache();
  res.json({
    success: true,
    data: {},
    source: 'cached',
    provider: 'mongo_cache',
    isLive: false,
    timestamp: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    message: 'Market snapshots cleared',
  });
};
