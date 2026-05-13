import { Router } from 'express';
import { create, getCompetitions, join } from '../controllers/competitionController';

const router = Router();

router.get('/', getCompetitions);
router.post('/', create);
router.post('/:id/join', join);

export default router;
