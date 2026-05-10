import { Router } from 'express';
import stockRoutes from './stocks';
import recommendationRoutes from './recommendations';
import sectorRoutes from './sectors';
import watchlistRoutes from './watchlist';

const router = Router();

router.use('/stocks', stockRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/sectors', sectorRoutes);
router.use('/watchlist', watchlistRoutes);

export default router;
