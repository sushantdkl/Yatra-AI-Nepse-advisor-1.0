import { useEffect, useState } from 'react';
import recommendationService from '../services/recommendationService';
import { Recommendation, Signal } from '../types';

interface Filters {
  signal?: Signal | 'ALL';
  sector?: string;
  minConfidence?: number;
}

const useRecommendations = (filters?: Filters) => {
  const [data, setData] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        let recs = await recommendationService.getAll();
        if (filters?.signal && filters.signal !== 'ALL') {
          recs = recs.filter((r) => r.signal === filters.signal);
        }
        if (filters?.sector) {
          recs = recs.filter((r) => r.sector === filters.sector);
        }
        if (filters?.minConfidence) {
          recs = recs.filter((r) => r.confidenceScore >= filters.minConfidence!);
        }
        setData(recs);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load recommendations');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters?.signal, filters?.sector, filters?.minConfidence]);

  return { data, loading, error };
};

export default useRecommendations;
