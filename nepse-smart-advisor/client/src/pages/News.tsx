import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw, Search } from 'lucide-react';
import { NewsItem } from '../types';
import { newsAPI } from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import MarketSourceBadge from '../components/ui/MarketSourceBadge';
import StateCard from '../components/ui/StateCard';
import { formatDate } from '../utils/formatters';

const NewsPage: React.FC = () => {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [source, setSource] = useState('unavailable');
  const [provider, setProvider] = useState<string | undefined>();
  const [lastUpdated, setLastUpdated] = useState<string | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await newsAPI.getAll();
      setItems(response.items);
      setSource(response.source);
      setProvider(response.provider);
      setLastUpdated(response.lastUpdated);
      setMessage(response.message);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load news');
      setItems([]);
      setSource('unavailable');
      setProvider(undefined);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(items.map((item) => item.category || 'Market News')))], [items]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!term) return true;
      return (
        item.title.toLowerCase().includes(term) ||
        item.summary.toLowerCase().includes(term) ||
        item.relatedSymbols.some((symbol) => symbol.toLowerCase().includes(term))
      );
    });
  }, [items, query, category]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Market News"
        title="Nepali Share Market News"
        subtitle="Backend-fetched public news context for Yatra AI insights and virtual trading practice."
        actions={
          <>
            <MarketSourceBadge source={source as any} provider={provider} lastUpdated={lastUpdated} />
            <button
              onClick={() => void load()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-200 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </>
        }
      />

      {message && (
        <p className="rounded-xl border border-white/10 bg-[#050816] p-3 text-xs text-slate-400">{message}</p>
      )}

      <section className="grid gap-3 rounded-xl border border-white/10 bg-[#050816] p-3 md:grid-cols-[1fr_auto]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-9 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            placeholder="Search news, category, or symbol"
          />
        </label>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </section>

      {error && <StateCard tone="error" title="News unavailable" message={error} onAction={() => void load()} />}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <article key={`${item.title}-${item.publishedAt}`} className="rounded-xl border border-white/10 bg-[#050816] p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">{item.source} - {item.category}</p>
                  <h2 className="mt-1 line-clamp-2 font-semibold text-slate-50">{item.title}</h2>
                </div>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-white/10 p-2 text-slate-300 hover:border-accent hover:text-accent"
                    aria-label={`Read ${item.title}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
              <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-400">{item.summary}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>{formatDate(item.publishedAt)}</span>
                <span>{item.relatedSymbols.length ? item.relatedSymbols.join(', ') : 'General market'}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <StateCard title="No news matched" message="Try a different keyword or category." onAction={() => setQuery('')} actionLabel="Clear search" />
      )}
    </div>
  );
};

export default NewsPage;
