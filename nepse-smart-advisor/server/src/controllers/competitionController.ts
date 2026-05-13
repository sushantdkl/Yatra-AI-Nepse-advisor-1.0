import { Request, Response } from 'express';
import {
  createCompetition,
  joinCompetition,
  listCompetitions,
} from '../services/competitionService';

export const getCompetitions = async (_req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: await listCompetitions(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load competitions',
    });
  }
};

export const create = async (req: Request, res: Response) => {
  try {
    if (!req.body.name) {
      return res.status(400).json({ success: false, message: 'Competition name is required' });
    }

    return res.status(201).json({
      success: true,
      data: await createCompetition(req.body),
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to create competition',
    });
  }
};

export const join = async (req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: await joinCompetition(
        req.params.id,
        req.body?.userId || req.query.userId,
        req.body?.displayName || req.query.displayName
      ),
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to join competition',
    });
  }
};
