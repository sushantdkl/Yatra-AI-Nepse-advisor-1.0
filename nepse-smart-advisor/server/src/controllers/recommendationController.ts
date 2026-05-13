import { Request, Response } from 'express';
import { Recommendation } from '../models/Recommendation';
import {
  generateRecommendation,
  generateAllRecommendations,
  generateRuleBasedRecommendations,
} from '../services/recommendationEngine';

const applyRecommendationFilters = (
  recs: any[],
  query: Record<string, string>
) => {
  const { signal, sector, minConfidence = '0', sortBy } = query;
  const minConf = Number(minConfidence) || 0;
  let next = recs.filter((rec) => {
    if (signal && rec.signal !== signal) return false;
    if (sector && rec.sector !== sector) return false;
    return Number(rec.confidenceScore || 0) >= minConf;
  });

  next = [...next].sort((a, b) => {
    if (sortBy === 'sector') return String(a.sector || '').localeCompare(String(b.sector || ''));
    if (sortBy === 'newest') return +new Date(b.generatedAt) - +new Date(a.generatedAt);
    return Number(b.confidenceScore || 0) - Number(a.confidenceScore || 0);
  });

  return next;
};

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

    let recs = await Recommendation.find(filter).sort(sort).lean();
    if (!recs.length) {
      recs = (await generateRuleBasedRecommendations(120)) as any[];
      recs = applyRecommendationFilters(recs, req.query as Record<string, string>);
    }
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
    let recs = await Recommendation.find({
      isActive: true,
      signal: { $in: ['BUY', 'STRONG_BUY'] },
    })
      .sort({ confidenceScore: -1 })
      .limit(10)
      .lean();

    if (!recs.length) {
      recs = ((await generateRuleBasedRecommendations(120)) as any[])
        .filter((rec) => rec.signal === 'BUY' || rec.signal === 'STRONG_BUY')
        .sort((a, b) => (b.confidenceScore || 0) - (a.confidenceScore || 0))
        .slice(0, 10);
    }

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
    const upperSymbol = symbol.toUpperCase();
    let rec = await Recommendation.findOne({ symbol: upperSymbol, isActive: true })
      .sort({ generatedAt: -1 })
      .lean();

    if (!rec) {
      const generated = await generateRecommendation(upperSymbol);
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

export const getAiInsightBySymbol = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    const generated = await generateRecommendation(upperSymbol);
    const rec = (generated as any).toObject ? (generated as any).toObject() : (generated as any);

    return res.json({
      success: true,
      data: {
        symbol: rec.symbol,
        signal: rec.signal === 'STRONG_BUY' ? 'BUY' : rec.signal === 'STRONG_SELL' ? 'SELL' : rec.signal,
        confidence: rec.confidenceScore,
        confidenceScore: rec.confidenceScore,
        riskScore: rec.riskScore,
        insightTitle: rec.insightTitle || rec.reasoning?.split(':')[0] || 'Yatra AI Insight',
        explanation: rec.reasoning,
        factors: rec.factors || [],
        disclaimer: rec.disclaimer || 'Educational insight only. Not financial advice.',
      },
      source: 'cached',
      provider: 'yatra_local_ai',
      isLive: false,
      lastUpdated: rec.generatedAt || new Date().toISOString(),
      message: `AI insight generated for ${upperSymbol}`,
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get AI insight' });
  }
};

export const getSectorRecommendations = async (req: Request, res: Response) => {
  try {
    const { sector } = req.params;
    let recs = await Recommendation.find({
      sector,
      isActive: true,
    })
      .sort({ confidenceScore: -1 })
      .lean();

    if (!recs.length) {
      recs = ((await generateRuleBasedRecommendations(120)) as any[])
        .filter((rec) => rec.sector === sector)
        .sort((a, b) => (b.confidenceScore || 0) - (a.confidenceScore || 0));
    }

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
