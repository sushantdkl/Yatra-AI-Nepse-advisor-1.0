import React from 'react';

interface Props {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

const PageHeader: React.FC<Props> = ({ title, subtitle, eyebrow, actions }) => (
  <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{eyebrow}</p>}
      <h1 className="text-xl font-semibold text-slate-950 dark:text-slate-50 md:text-2xl">{title}</h1>
      {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export default PageHeader;
