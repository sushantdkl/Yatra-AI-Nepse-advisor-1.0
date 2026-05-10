import api from './api';
import { Recommendation } from '../types';

const recommendationService = {
  async getAll(): Promise<Recommendation[]> {
    const res = await api.get('/recommendations');
    return res.data;
  },
  async getTop(): Promise<Recommendation[]> {
    const res = await api.get('/recommendations/top');
    return res.data;
  },
  async getBySector(sector: string): Promise<Recommendation[]> {
    const res = await api.get(`/recommendations/sector/${sector}`);
    return res.data;
  },
  async getBySymbol(symbol: string): Promise<Recommendation> {
    const res = await api.get(`/recommendations/${symbol}`);
    return res.data;
  },
  async getInstitutionalSignals(): Promise<Recommendation[]> {
    const res = await api.get('/recommendations/signals/institutional');
    return res.data;
  },
};

export default recommendationService;
