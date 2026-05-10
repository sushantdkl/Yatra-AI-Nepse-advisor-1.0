export { BaseRepository } from './BaseRepository';
export { StockRepository } from './StockRepository';
export { StockPriceRepository } from './StockPriceRepository';
export { WatchlistRepository } from './WatchlistRepository';
export { RecommendationRepository } from './RecommendationRepository';

// Create singleton instances
export const stockRepository = new StockRepository();
export const stockPriceRepository = new StockPriceRepository();
export const watchlistRepository = new WatchlistRepository();
export const recommendationRepository = new RecommendationRepository();
