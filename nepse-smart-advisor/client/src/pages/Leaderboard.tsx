import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { leaderboardAPI } from '../services/api';
import { LeaderboardRow } from '../types';
import LeaderboardTable from '../components/trading/LeaderboardTable';
import useSocket from '../hooks/useSocket';
import PageHeader from '../components/ui/PageHeader';
import StateCard from '../components/ui/StateCard';

const LeaderboardPage: React.FC = () => {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { socket } = useSocket();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await leaderboardAPI.get({ limit: 50 }));
    } catch (err: any) {
      setRows([]);
      setError(err?.response?.data?.message || 'Unable to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const handleLeaderboardUpdate = (payload: any) => {
      if (Array.isArray(payload?.data)) setRows(payload.data);
    };
    socket.on('leaderboard-update', handleLeaderboardUpdate);
    return () => {
      socket.off('leaderboard-update', handleLeaderboardUpdate);
    };
  }, [socket]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Virtual Trading"
        title="Leaderboard"
        subtitle="Rankings are based on virtual portfolio return percentage."
        actions={
          <button
            onClick={() => void load()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-200 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        }
      />
      {error && <StateCard tone="error" title="Leaderboard unavailable" message={error} onAction={() => void load()} />}
      {loading ? <div className="h-40 rounded-xl bg-white/5 animate-pulse" /> : <LeaderboardTable rows={rows} />}
    </div>
  );
};

export default LeaderboardPage;
