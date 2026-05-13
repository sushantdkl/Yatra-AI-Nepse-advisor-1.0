import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'default' | 'error';
}

const StateCard: React.FC<Props> = ({
  title,
  message,
  actionLabel = 'Retry',
  onAction,
  tone = 'default',
}) => (
  <div
    className={`rounded-xl border p-5 text-center text-sm ${
      tone === 'error'
        ? 'border-red-500/40 bg-red-950/30 text-red-100'
        : 'border-white/10 bg-[#050816] text-slate-200'
    }`}
  >
    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/5">
      <AlertCircle className="h-5 w-5" />
    </div>
    <h2 className="font-semibold">{title}</h2>
    {message && <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">{message}</p>}
    {onAction && (
      <button
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
      >
        <RefreshCw className="h-4 w-4" />
        {actionLabel}
      </button>
    )}
  </div>
);

export default StateCard;
