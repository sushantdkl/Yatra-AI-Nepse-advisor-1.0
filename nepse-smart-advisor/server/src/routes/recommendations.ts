import { Router } from 'express';
import {
  getAllRecommendations,
  getTopRecommendations,
  getRecommendationBySymbol,
  getSectorRecommendations,
  getInstitutionalSignals,
  refreshRecommendations,
} from '../controllers/recommendationController';

const router = Router();

router.get('/', getAllRecommendations);
router.get('/top', getTopRecommendations);
router.get('/institutional', getInstitutionalSignals);
router.get('/sector/:sector', getSectorRecommendations);
router.get('/:symbol', getRecommendationBySymbol);
router.post('/refresh', refreshRecommendations);

export default router;
