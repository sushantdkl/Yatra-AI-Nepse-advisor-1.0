import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { competitionAPI } from '../services/api';
import { Competition } from '../types';
import CompetitionCard from '../components/trading/CompetitionCard';
import PageHeader from '../components/ui/PageHeader';
import StateCard from '../components/ui/StateCard';

const CompetitionsPage: React.FC = () => {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [name, setName] = useState('Yatra Weekly NEPSE Challenge');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCompetitions(await competitionAPI.getAll());
    } catch (err: any) {
      setCompetitions([]);
      setError(err?.response?.data?.message || 'Unable to load competitions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const join = async (id: string) => {
    try {
      await competitionAPI.join(id);
      toast.success('Joined competition');
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Unable to join competition');
    }
  };

  const create = async () => {
    if (!name.trim()) {
      toast.error('Competition name is required');
      return;
    }
    try {
      await competitionAPI.create({
        name: name.trim(),
        description: 'A Yatra V2 virtual trading league with NPR practice balance.',
        startingBalance: 1_000_000,
      });
      toast.success('Competition created');
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Unable to create competition');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Virtual Trading"
        title="Competitions"
        subtitle="Create or join virtual NEPSE trading challenges."
      />

      <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#050816] p-3 sm:flex-row">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
        <button
          onClick={create}
          disabled={!name.trim()}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
      </div>

      {error && <StateCard tone="error" title="Competitions unavailable" message={error} onAction={() => void load()} />}
      {loading ? (
        <div className="h-40 rounded-xl bg-white/5 animate-pulse" />
      ) : !competitions.length && !error ? (
        <StateCard title="No competitions yet" message="Create the first Yatra V2 virtual trading challenge to start a leaderboard." />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {competitions.map((competition) => (
            <CompetitionCard key={competition._id} competition={competition} onJoin={join} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitionsPage;
