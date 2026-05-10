import axios, { AxiosError } from 'axios';
import {
  AuthState,
  MarketOverview,
  Recommendation,
  Stock,
  StockPrice,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false,
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!error.response) {
      console.error('Network error or server unavailable');
    } else {
      console.error('API error', error.response.data || error.message);
    }
    return Promise.reject(error);
  }
);

// Stock API

export const stockAPI = {
  async getAll(params?: { sector?: string; search?: string; page?: number; limit?: number }): Promise<Stock[]> {
    const res = await api.get('/stocks', { params });
    return res.data.data ?? res.data;
  },
  async getBySymbol(symbol: string): Promise<{ stock: Stock; latestPrice?: StockPrice; recommendation?: Recommendation }>
  {
    const res = await api.get(`/stocks/${symbol}`);
    return res.data;
  },
  async getPrices(symbol: string, days?: number): Promise<StockPrice[]> {
    const res = await api.get(`/stocks/${symbol}/prices`, { params: days ? { days } : undefined });
    return res.data;
  },
  async getTechnicals(symbol: string): Promise<any> {
    const res = await api.get(`/stocks/${symbol}/technicals`);
    return res.data;
  },
  async getFundamentals(symbol: string): Promise<any> {
    const res = await api.get(`/stocks/${symbol}/fundamentals`);
    return res.data;
  },
  async getMarketOverview(): Promise<MarketOverview> {
    const res = await api.get('/stocks/market/overview');
    return res.data;
  },
};

// Recommendation API

export const recommendationAPI = {
  async getAll(params?: { signal?: string; sector?: string; minConfidence?: number; sortBy?: string }): Promise<Recommendation[]> {
    const res = await api.get('/recommendations', { params });
    return res.data;
  },
  async getTop(): Promise<Recommendation[]> {
    const res = await api.get('/recommendations/top');
    return res.data;
  },
  async getBySymbol(symbol: string): Promise<Recommendation> {
    const res = await api.get(`/recommendations/${symbol}`);
    return res.data;
  },
  async getBySector(sector: string): Promise<Recommendation[]> {
    const res = await api.get(`/recommendations/sector/${sector}`);
    return res.data;
  },
  async getInstitutional(): Promise<Recommendation[]> {
    const res = await api.get('/recommendations/institutional');
    return res.data;
  },
  async refresh(): Promise<void> {
    await api.post('/recommendations/refresh');
  },
};

// Sector API

export const sectorAPI = {
  async getAll(): Promise<any[]> {
    const res = await api.get('/sectors');
    return res.data;
  },
  async getStocks(sector: string): Promise<Stock[]> {
    const res = await api.get(`/sectors/${sector}/stocks`);
    return res.data;
  },
};

// Watchlist API

export const watchlistAPI = {
  async get(): Promise<Stock[]> {
    const res = await api.get('/watchlist');
    return res.data;
  },
  async add(symbol: string): Promise<void> {
    await api.post('/watchlist', { symbol });
  },
  async remove(symbol: string): Promise<void> {
    await api.delete(`/watchlist/${symbol}`);
  },
};

// NEPSE API - Real-time NEPSE data from backend

export const nepseAPI = {
  async getHealth(): Promise<any> {
    try {
      const res = await api.get('/nepse/health');
      return res.data;
    } catch (error) {
      console.error('NEPSE health check failed:', error);
      throw error;
    }
  },

  async getSummary(): Promise<any> {
    try {
      const res = await api.get('/nepse/summary');
      return res.data;
    } catch (error) {
      console.error('NEPSE summary fetch failed:', error);
      throw error;
    }
  },

  async getLiveMarket(): Promise<any> {
    try {
      const res = await api.get('/nepse/live');
      return res.data;
    } catch (error) {
      console.error('NEPSE live market fetch failed:', error);
      throw error;
    }
  },

  async getPriceVolume(): Promise<any> {
    try {
      const res = await api.get('/nepse/price-volume');
      return res.data;
    } catch (error) {
      console.error('NEPSE price volume fetch failed:', error);
      throw error;
    }
  },

  async getTopGainers(): Promise<any> {
    try {
      const res = await api.get('/nepse/top-gainers');
      return res.data;
    } catch (error) {
      console.error('NEPSE top gainers fetch failed:', error);
      throw error;
    }
  },

  async getTopLosers(): Promise<any> {
    try {
      const res = await api.get('/nepse/top-losers');
      return res.data;
    } catch (error) {
      console.error('NEPSE top losers fetch failed:', error);
      throw error;
    }
  },

  async getCompanies(): Promise<any> {
    try {
      const res = await api.get('/nepse/companies');
      return res.data;
    } catch (error) {
      console.error('NEPSE companies fetch failed:', error);
      throw error;
    }
  },

  async getIndex(): Promise<any> {
    try {
      const res = await api.get('/nepse/index');
      return res.data;
    } catch (error) {
      console.error('NEPSE index fetch failed:', error);
      throw error;
    }
  },

  async validateSymbol(symbol: string): Promise<any> {
    try {
      const res = await api.get(`/nepse/validate/${symbol}`);
      return res.data;
    } catch (error) {
      console.error(`NEPSE validation failed for ${symbol}:`, error);
      throw error;
    }
  },

  async getSuggestions(symbol: string): Promise<any> {
    try {
      const res = await api.get(`/nepse/suggestions/${symbol}`);
      return res.data;
    } catch (error) {
      console.error(`NEPSE suggestions failed for ${symbol}:`, error);
      throw error;
    }
  },

  async getStatus(): Promise<any> {
    try {
      const res = await api.get('/nepse/status');
      return res.data;
    } catch (error) {
      console.error('NEPSE status fetch failed:', error);
      throw error;
    }
  },
};

export default api;
