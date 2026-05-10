import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, actionLabel, onAction }) => {
  return (
    <div className="w-full flex flex-col items-center justify-center text-center gap-2 py-6 px-4 text-xs text-slate-400">
      {icon && <div className="mb-1 text-slate-300">{icon}</div>}
      <div className="font-semibold text-slate-100 text-sm">{title}</div>
      <p className="max-w-xs text-[11px]">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-2 inline-flex items-center px-3 py-1.5 rounded-full border border-accent text-accent text-[11px] hover:bg-accent/10"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
