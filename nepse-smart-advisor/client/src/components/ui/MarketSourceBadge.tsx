import React from 'react';
import { Database, Radio, School, WifiOff } from 'lucide-react';
import { MarketSourceStatus } from '../../types';

interface Props {
  source?: MarketSourceStatus;
  lastUpdated?: string;
  provider?: string;
}

const sourceConfig: Record<MarketSourceStatus, { label: string; className: string; icon: React.ReactNode }> = {
  live: {
    label: 'Live',
    className: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
    icon: <Radio className="w-3 h-3" />,
  },
  cached: {
    label: 'Cached',
    className: 'border-sky-400/40 bg-sky-500/10 text-sky-300',
    icon: <Database className="w-3 h-3" />,
  },
  fallback: {
    label: 'Fallback',
    className: 'border-amber-400/40 bg-amber-500/10 text-amber-300',
    icon: <School className="w-3 h-3" />,
  },
  practice: {
    label: 'Practice',
    className: 'border-violet-400/40 bg-violet-500/10 text-violet-300',
    icon: <School className="w-3 h-3" />,
  },
  unavailable: {
    label: 'Unavailable',
    className: 'border-red-400/40 bg-red-500/10 text-red-300',
    icon: <WifiOff className="w-3 h-3" />,
  },
};

const MarketSourceBadge: React.FC<Props> = ({ source = 'unavailable', lastUpdated, provider }) => {
  const config = sourceConfig[source] || sourceConfig.unavailable;
  const providerLabel =
    provider && import.meta.env.DEV ? ` via ${provider.replace(/_/g, ' ')}` : '';
  return (
    <span
      title={
        lastUpdated
          ? `Last updated ${lastUpdated}${providerLabel}`
          : `Market data source: ${config.label}${providerLabel}`
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${config.className}`}
    >
      {config.icon}
      {config.label}
      {provider && import.meta.env.DEV ? <span className="hidden sm:inline opacity-75">/{provider}</span> : null}
    </span>
  );
};

export default MarketSourceBadge;
