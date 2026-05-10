import api from './api';
import { MarketOverview, Stock, StockPrice, Recommendation } from '../types';

const stockService = {
  async getStocks(params?: { sector?: string; search?: string }): Promise<Stock[]> {
    const res = await api.get('/stocks', { params });
    return res.data;
  },
  async getMarketOverview(): Promise<MarketOverview> {
    const res = await api.get('/stocks/market/overview');
    return res.data;
  },
  async getStock(symbol: string): Promise<{
    stock: Stock;
    latestPrice: StockPrice | null;
    recommendation: Recommendation | null;
  }> {
    const res = await api.get(`/stocks/${symbol}`);
    return res.data;
  },
  async getPrices(symbol: string, days = 90): Promise<StockPrice[]> {
    const res = await api.get(`/stocks/${symbol}/prices`, { params: { days } });
    return res.data;
  },
  async getTechnicals(symbol: string) {
    const res = await api.get(`/stocks/${symbol}/technicals`);
    return res.data;
  },
  async getFundamentals(symbol: string) {
    const res = await api.get(`/stocks/${symbol}/fundamentals`);
    return res.data;
  },
  async getFloorsheet(symbol: string) {
    const res = await api.get(`/stocks/${symbol}/floorsheet`);
    return res.data;
  },
};

export default stockService;
