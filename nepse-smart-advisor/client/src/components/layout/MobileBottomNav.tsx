import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, Briefcase, Home, LineChart, Trophy } from 'lucide-react';

const items = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/stocks', label: 'Market', icon: BarChart3 },
  { to: '/trading-chart', label: 'Charts', icon: LineChart },
  { to: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
];

const MobileBottomNav: React.FC = () => (
  <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#07111d]/95 px-2 py-1.5 backdrop-blur lg:hidden">
    <div className="grid grid-cols-5 gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex min-h-12 flex-col items-center justify-center rounded-lg text-[10px] focus:outline-none focus:ring-2 focus:ring-accent ${
                isActive ? 'bg-white/10 text-accent' : 'text-slate-300'
              }`
            }
          >
            <Icon className="mb-0.5 h-4 w-4" />
            {item.label}
          </NavLink>
        );
      })}
    </div>
  </nav>
);

export default MobileBottomNav;
