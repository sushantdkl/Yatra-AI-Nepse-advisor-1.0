import { Router } from 'express';
import { getPerformance, getPortfolio } from '../controllers/portfolioController';

const router = Router();

router.get('/', getPortfolio);
router.get('/performance', getPerformance);

export default router;
