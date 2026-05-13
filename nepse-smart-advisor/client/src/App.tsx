import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { MarketProvider } from './context/MarketContext';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ErrorBoundary from './components/ui/ErrorBoundary';

const Home = lazy(() => import('./pages/Home'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const RecommendationsPage = lazy(() => import('./pages/Recommendations'));
const SectorsPage = lazy(() => import('./pages/Sectors'));
const StockDetail = lazy(() => import('./pages/StockDetail'));
const WatchlistPage = lazy(() => import('./pages/Watchlist'));
const ProfilePage = lazy(() => import('./pages/Profile'));
const StocksPage = lazy(() => import('./pages/Stocks'));
const PortfolioPage = lazy(() => import('./pages/Portfolio'));
const TradingPage = lazy(() => import('./pages/Trading'));
const TradingChartPage = lazy(() => import('./pages/TradingChart'));
const LeaderboardPage = lazy(() => import('./pages/Leaderboard'));
const CompetitionsPage = lazy(() => import('./pages/Competitions'));
const NewsPage = lazy(() => import('./pages/News'));

const App: React.FC = () => {
	return (
		<AuthProvider>
			<MarketProvider>
				<div className="min-h-screen w-full flex flex-col bg-slate-50 text-slate-900 dark:bg-gradient-to-br dark:from-navy dark:to-dark dark:text-gray-100">
					<Navbar />
					<div className="flex flex-1 max-w-7xl w-full mx-auto pt-4 pb-24 lg:pb-8 px-3 sm:px-4 gap-4 overflow-x-hidden">
						<Sidebar />
						<main className="flex-1 min-w-0">
							<ErrorBoundary>
								<Suspense fallback={<div className="h-40 bg-white/5 rounded-xl animate-pulse" />}>
									<Routes>
										<Route path="/" element={<Home />} />
										<Route path="/dashboard" element={<Dashboard />} />
										<Route path="/stocks" element={<StocksPage />} />
										<Route path="/stocks/:symbol" element={<StockDetail />} />
										<Route path="/recommendations" element={<RecommendationsPage />} />
										<Route path="/ai-insights" element={<RecommendationsPage />} />
										<Route path="/sectors" element={<SectorsPage />} />
										<Route path="/watchlist" element={<WatchlistPage />} />
										<Route path="/portfolio" element={<PortfolioPage />} />
										<Route path="/trading" element={<TradingPage />} />
										<Route path="/trading-chart" element={<TradingChartPage />} />
										<Route path="/leaderboard" element={<LeaderboardPage />} />
										<Route path="/competitions" element={<CompetitionsPage />} />
										<Route path="/news" element={<NewsPage />} />
										<Route path="/profile" element={<ProfilePage />} />
										<Route path="*" element={<Navigate to="/" replace />} />
									</Routes>
								</Suspense>
							</ErrorBoundary>
						</main>
					</div>
					<MobileBottomNav />
					<Toaster position="top-right" />
				</div>
			</MarketProvider>
		</AuthProvider>
	);
};

export default App;
