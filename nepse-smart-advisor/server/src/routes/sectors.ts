import { Router } from 'express';
import { getAllSectors, getSectorStocks } from '../controllers/sectorController';

const router = Router();

router.get('/', getAllSectors);
router.get('/:sector/stocks', getSectorStocks);

export default router;
