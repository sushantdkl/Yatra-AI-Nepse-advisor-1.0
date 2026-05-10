import { useEffect, useState } from 'react';
import stockService from '../services/stockService';
import { Stock } from '../types';

const useStocks = (filters?: { sector?: string; search?: string }) => {
  const [data, setData] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await stockService.getStocks(filters);
        setData(res);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load stocks');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters?.sector, filters?.search]);

  return { data, loading, error };
};

export default useStocks;
