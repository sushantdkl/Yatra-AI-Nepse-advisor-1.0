import React from 'react';
import { NavLink } from 'react-router-dom';
import { useMarket } from '../../context/MarketContext';

const Sidebar: React.FC = () => {
  const { marketOverview, recommendations } = useMarket();

  const top3 = recommendations.slice(0, 3);
  const indexValue = Number(marketOverview?.nepseIndex ?? 0);
  const hasIndex = Number.isFinite(indexValue) && indexValue > 0;
  const indexChange = Number(marketOverview?.indexChange ?? 0);
  const indexChangePercent = Number(marketOverview?.indexChangePercent ?? 0);

  return (
    <aside className="sticky top-24 hidden h-[calc(100vh-7rem)] w-64 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#0B1520] lg:flex">
      <div className="p-4 text-xs font-semibold text-gray-400 uppercase">Navigation</div>
      <nav className="px-2 space-y-1 text-sm">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Dashboard
        </NavLink>
        <NavLink
          to="/recommendations"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Recommendations
        </NavLink>
        <NavLink
          to="/ai-insights"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          AI Insights
        </NavLink>
        <NavLink
          to="/sectors"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Sectors
        </NavLink>
        <NavLink
          to="/trading"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Trading
        </NavLink>
        <NavLink
          to="/trading-chart"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Charts
        </NavLink>
        <NavLink
          to="/news"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          News
        </NavLink>
        <NavLink
          to="/portfolio"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Portfolio
        </NavLink>
        <NavLink
          to="/leaderboard"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Leaderboard
        </NavLink>
        <NavLink
          to="/competitions"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Competitions
        </NavLink>
        <NavLink
          to="/watchlist"
          className={({ isActive }) =>
            `block px-3 py-2 rounded-md hover:bg-white/5 ${isActive ? 'bg-white/10 text-accent' : 'text-gray-200'}`
          }
        >
          Watchlist
        </NavLink>
      </nav>
      <div className="mt-4 border-t border-white/10 p-4 space-y-3 text-xs text-gray-300">
        <div>
          <div className="font-semibold text-[11px] text-gray-400 tracking-wide mb-1">
            NEPSE Index
          </div>
          {marketOverview ? (
            <div>
              <div className="text-sm font-semibold">
                {hasIndex ? indexValue.toFixed(2) : '--'}
              </div>
              <div
                className={`text-[11px] ${
                  indexChange >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {hasIndex ? `${indexChange.toFixed(2)} (${indexChangePercent.toFixed(2)}%)` : 'Index unavailable'}
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-gray-500">Loading index...</div>
          )}
        </div>

        <div>
          <div className="font-semibold text-[11px] text-gray-400 tracking-wide mb-1">
            Top Recommendations
          </div>
          {top3.length ? (
            <ul className="space-y-1">
              {top3.map((r) => (
                <li key={r._id} className="flex justify-between items-center">
                  <span className="text-xs font-medium">{r.symbol}</span>
                  <span className="text-[10px] text-gray-400">
                    {r.signal} · {Math.round(r.confidenceScore)}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-[11px] text-gray-500">No signals yet.</div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
