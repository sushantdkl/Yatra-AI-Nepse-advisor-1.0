import { Router } from 'express';
import { buy, history, sell } from '../controllers/tradeController';

const router = Router();

router.post('/buy', buy);
router.post('/sell', sell);
router.get('/history', history);

export default router;
