import { Router } from 'express';
import {
  getAllRecommendations,
  getTopRecommendations,
  getRecommendationBySymbol,
  getAiInsightBySymbol,
  getSectorRecommendations,
  getInstitutionalSignals,
  refreshRecommendations,
} from '../controllers/recommendationController';

const router = Router();

router.get('/', getAllRecommendations);
router.get('/top', getTopRecommendations);
router.get('/institutional', getInstitutionalSignals);
router.get('/insights/:symbol', getAiInsightBySymbol);
router.get('/sector/:sector', getSectorRecommendations);
router.get('/:symbol', getRecommendationBySymbol);
router.post('/refresh', refreshRecommendations);

export default router;
