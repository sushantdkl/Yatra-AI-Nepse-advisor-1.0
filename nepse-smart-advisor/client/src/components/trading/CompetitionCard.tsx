import React from 'react';
import { Trophy, Users } from 'lucide-react';
import { Competition } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface Props {
  competition: Competition;
  onJoin: (id: string) => void;
}

const CompetitionCard: React.FC<Props> = ({ competition, onJoin }) => (
  <article className="rounded-xl border border-white/10 bg-[#050816] p-4 text-xs">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-slate-50">{competition.name}</h2>
        <p className="mt-1 text-slate-400">{competition.description || 'Virtual NEPSE trading competition'}</p>
      </div>
      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300">
        {competition.status}
      </span>
    </div>

    <div className="mt-4 grid grid-cols-3 gap-2">
      <div>
        <p className="text-slate-500">Start</p>
        <p className="text-slate-200">{formatDate(competition.startsAt)}</p>
      </div>
      <div>
        <p className="text-slate-500">Balance</p>
        <p className="text-slate-200">{formatCurrency(competition.startingBalance)}</p>
      </div>
      <div>
        <p className="text-slate-500">Players</p>
        <p className="text-slate-200">{competition.participantCount ?? competition.participants.length}</p>
      </div>
    </div>

    {competition.leaderboardPreview?.length ? (
      <div className="mt-4 space-y-1 border-t border-white/10 pt-3">
        {competition.leaderboardPreview.map((row) => (
          <div key={row.userId} className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Trophy className="h-3 w-3 text-amber-300" />
              #{row.rank} {row.displayName}
            </span>
            <span className={row.totalProfitLossPercent >= 0 ? 'text-emerald-300' : 'text-red-300'}>
              {row.totalProfitLossPercent.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    ) : null}

    <button
      onClick={() => onJoin(competition._id)}
      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 font-semibold text-white hover:bg-sky-500"
    >
      <Users className="h-4 w-4" />
      Join Competition
    </button>
  </article>
);

export default CompetitionCard;
