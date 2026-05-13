import { StockRepository } from './StockRepository';
import { StockPriceRepository } from './StockPriceRepository';
import { WatchlistRepository } from './WatchlistRepository';
import { RecommendationRepository } from './RecommendationRepository';
import { TradeRepository } from './TradeRepository';
import { PortfolioRepository } from './PortfolioRepository';
import { CompetitionRepository } from './CompetitionRepository';

export { BaseRepository } from './BaseRepository';
export { StockRepository } from './StockRepository';
export { StockPriceRepository } from './StockPriceRepository';
export { WatchlistRepository } from './WatchlistRepository';
export { RecommendationRepository } from './RecommendationRepository';
export { TradeRepository } from './TradeRepository';
export { PortfolioRepository } from './PortfolioRepository';
export { CompetitionRepository } from './CompetitionRepository';

export const stockRepository = new StockRepository();
export const stockPriceRepository = new StockPriceRepository();
export const watchlistRepository = new WatchlistRepository();
export const recommendationRepository = new RecommendationRepository();
export const tradeRepository = new TradeRepository();
export const portfolioRepository = new PortfolioRepository();
export const competitionRepository = new CompetitionRepository();
