import { Request, Response } from 'express';
import {
  getNepseHealth,
  getNepseSummary,
  getNepseLiveMarket,
  getNepsePriceVolume,
  getNepseTopGainers,
  getNepseTopLosers,
  getNepseCompanyList,
  getNepseIndex,
  validateStockSymbol,
  getStockSuggestions,
  getApiStatus,
  clearCache,
} from '../services/nepseService';
import {
  mockNepseSummary,
  mockLiveMarket,
  mockTopGainers,
  mockTopLosers,
  mockCompanyList,
  mockNepseIndex,
  mockPriceVolume,
  mockValidateStock,
  mockStockSuggestions,
} from '../data/mockNepseData';

const ENABLE_MOCK_DATA = process.env.ENABLE_MOCK_NEPSE_DATA === 'true';

export const getHealth = async (req: Request, res: Response) => {
  try {
    const result = await getNepseHealth();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: { status: 'ok', message: 'Running on fallback data' },
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getSummary = async (req: Request, res: Response) => {
  try {
    const result = await getNepseSummary();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockNepseSummary,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Summary fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getLiveMarket = async (req: Request, res: Response) => {
  try {
    const result = await getNepseLiveMarket();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockLiveMarket,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Live market fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getPriceVolume = async (req: Request, res: Response) => {
  try {
    const result = await getNepsePriceVolume();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockPriceVolume,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Price volume fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getTopGainers = async (req: Request, res: Response) => {
  try {
    const result = await getNepseTopGainers();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockTopGainers,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Top gainers fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getTopLosers = async (req: Request, res: Response) => {
  try {
    const result = await getNepseTopLosers();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockTopLosers,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Top losers fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getCompanies = async (req: Request, res: Response) => {
  try {
    const result = await getNepseCompanyList();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockCompanyList,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Company list fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getIndex = async (req: Request, res: Response) => {
  try {
    const result = await getNepseIndex();

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockNepseIndex,
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Index fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const validateSymbol = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol parameter required',
        timestamp: new Date().toISOString(),
      });
    }

    const result = await validateStockSymbol(symbol);

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockValidateStock(symbol),
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Validation failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getSuggestions = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol parameter required',
        timestamp: new Date().toISOString(),
      });
    }

    const result = await getStockSuggestions(symbol);

    if (!result.success && ENABLE_MOCK_DATA) {
      return res.json({
        success: true,
        data: mockStockSuggestions(symbol),
        source: 'fallback',
        timestamp: new Date().toISOString(),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Suggestions fetch failed',
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
};

export const getStatus = async (req: Request, res: Response) => {
  try {
    const status = getApiStatus();
    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Status fetch failed',
      timestamp: new Date().toISOString(),
    });
  }
};

export const clearCacheEndpoint = async (req: Request, res: Response) => {
  try {
    clearCache();
    res.json({
      success: true,
      message: 'Cache cleared',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Cache clear failed',
      timestamp: new Date().toISOString(),
    });
  }
};
