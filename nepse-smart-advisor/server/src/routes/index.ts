import { Router } from 'express';
import stockRoutes from './stocks';
import recommendationRoutes from './recommendations';
import sectorRoutes from './sectors';
import watchlistRoutes from './watchlist';
import tradeRoutes from './trades';
import portfolioRoutes from './portfolio';
import competitionRoutes from './competitions';
import leaderboardRoutes from './leaderboard';

const router = Router();

router.use('/stocks', stockRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/sectors', sectorRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/trades', tradeRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/competitions', competitionRoutes);
router.use('/leaderboard', leaderboardRoutes);

export default router;
