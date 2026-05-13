import { Router } from 'express';
import { leaderboard } from '../controllers/leaderboardController';

const router = Router();

router.get('/', leaderboard);

export default router;
