import { Stock } from '../models/Stock';
import { Recommendation, Signal } from '../models/Recommendation';
import { StockPrice } from '../models/StockPrice';
import { generateTechnicalScore } from './technicalAnalysis';
import { generateFundamentalScore, analyzeFundamentals } from './fundamentalAnalysis';
import { detectInstitutionalBuying, generateInstitutionalAlert } from './institutionalDetector';

const mapScoreToSignal = (score: number): Signal => {
  if (score >= 90) return 'STRONG_BUY';
  if (score >= 75) return 'BUY';
  if (score >= 50) return 'HOLD';
  if (score >= 35) return 'SELL';
  return 'STRONG_SELL';
};

export const generateRecommendation = async (symbol: string) => {
  const stock = await Stock.findOne({ symbol }).lean();
  if (!stock) throw new Error('Stock not found');

  const prices = await StockPrice.find({ symbol }).sort({ date: 1 }).lean();
  if (!prices.length) throw new Error('No price data for symbol');

  const latest = prices[prices.length - 1];

  const technicalScore = await generateTechnicalScore(symbol);
  const fundamentalScore = await generateFundamentalScore(symbol);
  const institutionalData = await detectInstitutionalBuying(symbol, new Date());
  const institutionalBonus = institutionalData.detected ? 15 : 0;

  let confidenceScore = technicalScore * 0.5 + fundamentalScore * 0.35 + institutionalBonus;
  confidenceScore = Math.max(0, Math.min(100, confidenceScore));

  const signal = mapScoreToSignal(confidenceScore);
  const fundamentals = await analyzeFundamentals(symbol);
  const institutionalMessage = await generateInstitutionalAlert(symbol);

  const reasoning = `Signal: ${signal}. Technical score ${technicalScore.toFixed(
    1
  )}, fundamental score ${fundamentalScore.toFixed(1)}, institutional activity ${
    institutionalData.detected ? 'present' : 'absent'
  }. ${institutionalMessage}`.trim();

  const rec = await Recommendation.findOneAndUpdate(
    { symbol },
    {
      symbol,
      sector: stock.sector,
      signal,
      confidenceScore,
      currentPrice: latest.close || 0,
      targetPrice: latest.close ? latest.close * 1.1 : 0,
      technicalScore,
      fundamentalScore,
      institutionalActivity: institutionalData.detected,
      indicators: {},
      fundamentals,
      reasoning,
      generatedAt: new Date(),
      isActive: true,
    },
    { upsert: true, new: true }
  );

  return rec;
};

export const generateAllRecommendations = async () => {
  const stocks = await Stock.find({ isActive: true }).lean();
  for (const s of stocks) {
    try {
      await generateRecommendation(s.symbol);
    } catch (err) {
      console.error('Failed to generate recommendation for', s.symbol, err);
    }
  }
};
