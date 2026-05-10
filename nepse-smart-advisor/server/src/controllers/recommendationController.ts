import { Request, Response } from 'express';
import { Recommendation } from '../models/Recommendation';
import {
  generateRecommendation,
  generateAllRecommendations,
} from '../services/recommendationEngine';

export const getAllRecommendations = async (req: Request, res: Response) => {
  try {
    const { signal, sector, minConfidence = '0', sortBy } = req.query as Record<
      string,
      string
    >;

    const filter: any = { isActive: true };
    if (signal) filter.signal = signal;
    if (sector) filter.sector = sector;

    const minConf = Number(minConfidence) || 0;
    filter.confidenceScore = { $gte: minConf };

    const sort: any = { confidenceScore: -1 };
    if (sortBy === 'sector') {
      sort.sector = 1;
    }

    const recs = await Recommendation.find(filter).sort(sort).lean();
    return res.json(recs);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get recommendations' });
  }
};

export const getTopRecommendations = async (_req: Request, res: Response) => {
  try {
    const recs = await Recommendation.find({
      isActive: true,
      signal: { $in: ['BUY', 'STRONG_BUY'] },
    })
      .sort({ confidenceScore: -1 })
      .limit(10)
      .lean();

    return res.json(recs);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get top recommendations' });
  }
};

export const getRecommendationBySymbol = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    let rec = await Recommendation.findOne({ symbol, isActive: true })
      .sort({ generatedAt: -1 })
      .lean();

    if (!rec) {
      const generated = await generateRecommendation(symbol);
      rec = (generated as any).toObject ? (generated as any).toObject() : (generated as any);
    }

    return res.json(rec);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get recommendation' });
  }
};

export const getSectorRecommendations = async (req: Request, res: Response) => {
  try {
    const { sector } = req.params;
    const recs = await Recommendation.find({
      sector,
      isActive: true,
    })
      .sort({ confidenceScore: -1 })
      .lean();

    return res.json(recs);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get sector recommendations' });
  }
};

export const getInstitutionalSignals = async (_req: Request, res: Response) => {
  try {
    const recs = await Recommendation.find({
      institutionalActivity: true,
      isActive: true,
    })
      .sort({ confidenceScore: -1 })
      .lean();

    return res.json(recs);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Failed to get institutional signals',
    });
  }
};

export const refreshRecommendations = async (_req: Request, res: Response) => {
  try {
    await generateAllRecommendations();
    return res.json({
      success: true,
      message: 'Recommendations refreshed',
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to refresh recommendations' });
  }
};
