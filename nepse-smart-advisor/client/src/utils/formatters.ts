// Human-friendly price, volume and percentage formatting helpers

export const formatPrice = (price: number): string => {
  const value = Number.isFinite(price) ? price : 0;
  return `NPR ${value.toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatNumber = (num: number): string => {
  const value = Math.abs(num || 0);
  if (value >= 1_00_00_000) {
    // 1 crore and above
    return `${(num / 1_00_00_000).toFixed(1)}Cr`;
  }
  if (value >= 1_00_000) {
    // lakhs
    return `${(num / 1_00_000).toFixed(1)}L`;
  }
  if (value >= 1_000) {
    return `${(num / 1_000).toFixed(1)}K`;
  }
  return (num || 0).toString();
};

export const formatPercent = (num: number): string => {
  if (!Number.isFinite(num)) return '0.00%';
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  const value = Math.abs(num).toFixed(2);
  return `${sign}${value}%`;
};

export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-NP', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
};

export const formatCrore = (num: number): string => {
  if (!Number.isFinite(num)) return '0 Cr';
  return `${(num / 1_00_00_000).toFixed(1)} Cr`;
};

export const getSignalColor = (signal: string): string => {
  switch (signal) {
    case 'STRONG_BUY':
      return 'bg-emerald-500 text-black';
    case 'BUY':
      return 'border border-emerald-400 text-emerald-300';
    case 'HOLD':
      return 'bg-amber-500/20 text-amber-300';
    case 'WATCH':
      return 'border border-sky-400 text-sky-300';
    case 'SELL':
      return 'bg-orange-500/20 text-orange-300';
    case 'STRONG_SELL':
      return 'bg-red-600 text-white';
    default:
      return 'bg-slate-700 text-slate-100';
  }
};

export const getSignalLabel = (signal: string): string => {
  switch (signal) {
    case 'STRONG_BUY':
      return 'Strong Buy';
    case 'BUY':
      return 'Buy';
    case 'HOLD':
      return 'Hold';
    case 'WATCH':
      return 'Watch';
    case 'SELL':
      return 'Sell';
    case 'STRONG_SELL':
      return 'Strong Sell';
    default:
      return signal;
  }
};

// Backwards-compatible helpers used by older components

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', maximumFractionDigits: 2 }).format(
    value || 0
  );

export const legacyFormatPercent = (value: number) => `${value.toFixed(2)}%`;

export const legacyFormatNumber = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value || 0);
