import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { watchlistAPI } from '../services/api';
import { Sector } from '../types';

const sectors: Sector[] = [
  'Banking',
  'Hydropower',
  'Insurance',
  'Finance',
  'Microfinance',
  'Manufacturing',
];

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [risk, setRisk] = useState<'low' | 'medium' | 'high'>(
    (user?.preferences?.riskTolerance as 'low' | 'medium' | 'high' | undefined) || 'medium'
  );
  const [prefs, setPrefs] = useState<string[]>(user?.preferences?.preferredSectors || []);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [stats, setStats] = useState<{ watchlist: number; recsViewed: number }>({
    watchlist: 0,
    recsViewed: 0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await watchlistAPI.get();
        if (Array.isArray(res)) {
          setStats((prev) => ({ ...prev, watchlist: res.length }));
        } else if (res && Array.isArray((res as any).symbols)) {
          setStats((prev) => ({ ...prev, watchlist: (res as any).symbols.length }));
        }
      } catch {
        // ignore
      }
    };
    load();
  }, []);

  const toggleSector = (s: string) => {
    setPrefs((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleSave = () => {
    // For now we persist preferences locally only; could call a backend endpoint later.
    const stored = {
      riskTolerance: risk,
      preferredSectors: prefs,
      emailAlerts,
    };
    localStorage.setItem('nepse-preferences', JSON.stringify(stored));
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="font-semibold mb-1">Account</div>
          <div className="text-gray-300">{user?.name}</div>
          <div className="text-gray-400 text-xs">{user?.email}</div>
        </div>
        <div className="text-xs text-gray-400 space-y-1">
          <div>
            Member since <span className="text-gray-200">{new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-4">
            <span>Watchlist: {stats.watchlist}</span>
            <span>Recommendations viewed: {stats.recsViewed}</span>
          </div>
        </div>
      </div>

      <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3">
        <div className="font-semibold mb-1">Risk tolerance</div>
        <p className="text-xs text-gray-400 max-w-xl">
          Choose how much volatility you&apos;re comfortable with. We can use this to highlight more suitable ideas.
        </p>
        <div className="flex flex-wrap gap-2 text-xs mt-1">
          {(['low', 'medium', 'high'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRisk(r)}
              className={`px-3 py-1 rounded-full border ${
                risk === r ? 'border-accent bg-accent/10 text-accent' : 'border-white/10 text-gray-200'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3">
        <div className="font-semibold mb-1">Preferred sectors</div>
        <p className="text-xs text-gray-400 max-w-xl">
          We prioritise ideas from the sectors you care about most when surfacing dashboards and email alerts.
        </p>
        <div className="flex flex-wrap gap-2 text-xs mt-1">
          {sectors.map((s) => (
            <button
              key={s}
              onClick={() => toggleSector(s)}
              className={`px-3 py-1 rounded-full border ${
                prefs.includes(s)
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-white/10 text-gray-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3">
        <div className="font-semibold mb-1">Notifications</div>
        <div className="flex items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              className="accent-accent"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
            />
            <span>Email me when new top picks or institutional alerts are generated</span>
          </label>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <button
          onClick={handleSave}
          className="px-4 py-2 rounded-lg bg-accent hover:bg-blue-500 text-sm font-medium self-start"
        >
          Save preferences
        </button>
        <p className="text-[11px] text-gray-500">
          Preferences are stored locally in this prototype and are not yet synced to the server.
        </p>
      </div>
    </div>
  );
};

export default ProfilePage;
