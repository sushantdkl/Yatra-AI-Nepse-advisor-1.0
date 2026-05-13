import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMarket } from '../../context/MarketContext';
import { Bell, Search, Sun, Moon } from 'lucide-react';

const Navbar: React.FC = () => {
  const { user } = useAuth();
  const { marketOverview, recommendations, stocks } = useMarket();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'dark';
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'dark';
  });
  const navigate = useNavigate();

  const isOpen = marketOverview?.isMarketOpen;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim().toLowerCase()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  const searchResults = useMemo(() => {
    if (!debouncedSearch) return [] as typeof stocks;
    return stocks
      .filter(
        (s) =>
          s.symbol.toLowerCase().includes(debouncedSearch) ||
          (s.name || '').toLowerCase().includes(debouncedSearch)
      )
      .slice(0, 8);
  }, [stocks, debouncedSearch]);

  const today = new Date().toDateString();
  const todaysRecs = useMemo(
    () => recommendations.filter((r) => new Date(r.generatedAt).toDateString() === today),
    [recommendations, today]
  );
  const notifItems = todaysRecs.slice(0, 5);

  return (
    <header className="sticky top-0 z-20 bg-[#0D1B2A]/95 backdrop-blur border-b border-white/10">
      {/* Market status banner */}
      {marketOverview && (
        <div
          className={`w-full text-center text-[11px] px-4 py-1.5 border-b ${
            isOpen
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
              : 'bg-slate-900/70 border-slate-700 text-slate-200'
          }`}
        >
          {isOpen
            ? 'NEPSE Market is OPEN - Trading hours 11:00 AM - 3:00 PM NPT'
            : 'NEPSE Market is CLOSED - Outside trading hours. You can still explore data and signals.'}
        </div>
      )}
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 py-2 md:py-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex flex-col leading-tight">
            <span className="text-accent font-bold text-xl">Yatra</span>
            <span className="text-[10px] text-slate-400 tracking-wide">
              NEPSE AI Advisor, charting your journey
            </span>
          </div>
        </Link>
        <button
          className="xl:hidden inline-flex items-center justify-center p-2 rounded hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-accent"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">Toggle menu</span>
          <div className="space-y-1">
            <span className="block w-6 h-0.5 bg-white" />
            <span className="block w-6 h-0.5 bg-white" />
          </div>
        </button>
        <nav className="hidden xl:flex items-center gap-4 text-sm">
          <NavLink to="/" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Home
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Dashboard
          </NavLink>
          <NavLink to="/recommendations" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Recommendations
          </NavLink>
          <NavLink to="/sectors" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Sectors
          </NavLink>
          <NavLink to="/watchlist" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Watchlist
          </NavLink>
          <NavLink to="/trading" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Trading
          </NavLink>
          <NavLink to="/trading-chart" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Charts
          </NavLink>
          <NavLink to="/news" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            News
          </NavLink>
          <NavLink to="/portfolio" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Portfolio
          </NavLink>
          <NavLink to="/leaderboard" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Leaderboard
          </NavLink>
          <NavLink to="/competitions" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Competitions
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => (isActive ? 'text-accent' : 'text-gray-300')}>
            Profile
          </NavLink>
          <div className="flex items-center gap-3">
            {/* Global search */}
            <div className="relative">
              <button
                className="inline-flex items-center justify-center p-1.5 rounded-full hover:bg-white/10"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  setNotifOpen(false);
                }}
              >
                <Search className="w-4 h-4" />
              </button>
              {searchOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#020617] border border-white/10 rounded-xl p-2 shadow-lg">
                  <input
                    autoFocus
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchResults[0]) {
                        navigate(`/stocks/${searchResults[0].symbol}`);
                        setSearchOpen(false);
                        setSearchTerm('');
                      }
                    }}
                    placeholder="Search stock symbol or name"
                    className="w-full bg-[#050B12] border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  {searchResults.length > 0 && (
                    <div className="mt-2 max-h-52 overflow-y-auto text-xs">
                      {searchResults.map((s) => (
                        <button
                          key={s.symbol}
                          onClick={() => {
                            navigate(`/stocks/${s.symbol}`);
                            setSearchOpen(false);
                            setSearchTerm('');
                          }}
                          className="w-full text-left px-2 py-1 rounded hover:bg-white/5 flex justify-between gap-2"
                        >
                          <span className="font-semibold">{s.symbol}</span>
                          <span className="text-[10px] text-slate-400 line-clamp-1">{s.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {debouncedSearch && searchResults.length === 0 && (
                    <div className="mt-2 text-[11px] text-slate-500">No matches found.</div>
                  )}
                </div>
              )}
            </div>

            {/* Notification bell */}
            <div className="relative">
              <button
                className="relative inline-flex items-center justify-center p-1.5 rounded-full hover:bg-white/10"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setSearchOpen(false);
                }}
              >
                <Bell className="w-4 h-4" />
                {todaysRecs.length > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-emerald-500 text-[9px] px-1.5 py-0.5 text-black font-semibold">
                    {Math.min(9, todaysRecs.length)}+
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#020617] border border-white/10 rounded-xl p-2 shadow-lg text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-100">Today&apos;s signals</span>
                    <span className="text-[10px] text-slate-400">Last {notifItems.length} alerts</span>
                  </div>
                  {notifItems.length === 0 ? (
                    <div className="text-[11px] text-slate-500 py-2">No new recommendations today.</div>
                  ) : (
                    <div className="space-y-1 max-h-56 overflow-y-auto">
                      {notifItems.map((r) => (
                        <button
                          key={r._id}
                          onClick={() => {
                            navigate(`/stocks/${r.symbol}`);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left px-2 py-1 rounded hover:bg-white/5 flex justify-between gap-2"
                        >
                          <span className="font-semibold text-[11px]">{r.symbol}</span>
                          <span className="text-[10px] text-slate-400">{r.signal.replace('_', ' ')}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              className="inline-flex items-center justify-center p-1.5 rounded-full hover:bg-white/10"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <span
              className={`px-2 py-1 rounded-full text-[10px] font-semibold border ${
                isOpen
                  ? 'border-emerald-400/40 text-emerald-300 bg-emerald-500/10'
                  : 'border-red-400/40 text-red-300 bg-red-500/10'
              }`}
            >
              {isOpen ? 'MARKET OPEN' : 'MARKET CLOSED'}
            </span>
            <span className="text-[11px] text-slate-400">Welcome, {user?.name}</span>
          </div>
        </nav>
      </div>
      {open && (
        <div className="xl:hidden border-t border-white/10 bg-[#0D1B2A] px-4 pb-4 space-y-2">
          <NavLink to="/" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Home
          </NavLink>
          <NavLink to="/dashboard" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Dashboard
          </NavLink>
          <NavLink to="/recommendations" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Recommendations
          </NavLink>
          <NavLink to="/sectors" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Sectors
          </NavLink>
          <NavLink to="/watchlist" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Watchlist
          </NavLink>
          <NavLink to="/trading" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Trading
          </NavLink>
          <NavLink to="/trading-chart" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Charts
          </NavLink>
          <NavLink to="/news" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            News
          </NavLink>
          <NavLink to="/portfolio" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Portfolio
          </NavLink>
          <NavLink to="/leaderboard" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Leaderboard
          </NavLink>
          <NavLink to="/competitions" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Competitions
          </NavLink>
          <NavLink to="/profile" onClick={() => setOpen(false)} className="block py-1 text-gray-200">
            Profile
          </NavLink>
        </div>
      )}
    </header>
  );
};

export default Navbar;
