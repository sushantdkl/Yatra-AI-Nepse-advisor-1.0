import { Router } from 'express';
import { getAiInsightBySymbol } from '../controllers/recommendationController';

const router = Router();

router.get('/insights/:symbol', getAiInsightBySymbol);

export default router;
