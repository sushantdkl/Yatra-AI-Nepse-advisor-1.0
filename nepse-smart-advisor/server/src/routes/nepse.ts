import { Router } from 'express';
import {
  getHealth,
  getSummary,
  getLiveMarket,
  getPriceVolume,
  getTopGainers,
  getTopLosers,
  getTopTurnovers,
  getCompanies,
  getIndex,
  validateSymbol,
  getSuggestions,
  getStatus,
  clearCacheEndpoint,
} from '../controllers/nepseController';

const router = Router();

// NEPSE API endpoints
router.get('/health', getHealth);
router.get('/summary', getSummary);
router.get('/live', getLiveMarket);
router.get('/price-volume', getPriceVolume);
router.get('/top-gainers', getTopGainers);
router.get('/top-losers', getTopLosers);
router.get('/top-turnovers', getTopTurnovers);
router.get('/companies', getCompanies);
router.get('/index', getIndex);
router.get('/validate/:symbol', validateSymbol);
router.get('/suggestions/:symbol', getSuggestions);
router.get('/status', getStatus);
router.post('/cache-clear', clearCacheEndpoint);

export default router;
