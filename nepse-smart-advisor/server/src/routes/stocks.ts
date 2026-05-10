import { Router } from 'express';
import {
  getAllStocks,
  getStockBySymbol,
  getStockPrices,
  getTechnicals,
  getFundamentals,
  getFloorsheet,
  getMarketOverview,
} from '../controllers/stockController';

const router = Router();

router.get('/', getAllStocks);
router.get('/market/overview', getMarketOverview);
router.get('/:symbol', getStockBySymbol);
router.get('/:symbol/prices', getStockPrices);
router.get('/:symbol/technicals', getTechnicals);
router.get('/:symbol/fundamentals', getFundamentals);
router.get('/:symbol/floorsheet', getFloorsheet);

export default router;
