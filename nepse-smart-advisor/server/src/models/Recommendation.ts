import { Schema, model, Document } from 'mongoose';
import { Sector } from './Stock';

export type Signal = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'WATCH' | 'SELL' | 'STRONG_SELL';

export interface RecommendationIndicators {
  rsi?: number;
  macd?: number;
  macdSignal?: number;
  ma50?: number;
  ma200?: number;
  bollingerUpper?: number;
  bollingerLower?: number;
  volumeMA?: number;
  currentVolume?: number;
}

export interface RecommendationFundamentals {
  pe?: number;
  eps?: number;
  dividendYield?: number;
  bookValue?: number;
  sectorAvgPE?: number;
}

export interface IRecommendation extends Document {
  symbol: string;
  sector?: string | Sector;
  signal: Signal;
  confidenceScore: number;
  currentPrice?: number;
  targetPrice?: number;
  riskScore?: number;
  technicalScore?: number;
  fundamentalScore?: number;
  institutionalActivity: boolean;
  indicators: RecommendationIndicators;
  fundamentals: RecommendationFundamentals;
  reasoning?: string;
  anomalyDetected: boolean;
  anomalyDescription?: string;
  generatedAt: Date;
  isActive: boolean;
}

const RecommendationSchema = new Schema<IRecommendation>({
  symbol: { type: String, required: true, index: true },
  sector: { type: String },
  signal: {
    type: String,
    enum: ['STRONG_BUY', 'BUY', 'HOLD', 'WATCH', 'SELL', 'STRONG_SELL'],
    required: true,
  },
  confidenceScore: { type: Number, min: 0, max: 100 },
  currentPrice: { type: Number },
  targetPrice: { type: Number },
  riskScore: { type: Number, min: 0, max: 100 },
  technicalScore: { type: Number },
  fundamentalScore: { type: Number },
  institutionalActivity: { type: Boolean, default: false },
  indicators: {
    rsi: { type: Number },
    macd: { type: Number },
    macdSignal: { type: Number },
    ma50: { type: Number },
    ma200: { type: Number },
    bollingerUpper: { type: Number },
    bollingerLower: { type: Number },
    volumeMA: { type: Number },
    currentVolume: { type: Number },
  },
  fundamentals: {
    pe: { type: Number },
    eps: { type: Number },
    dividendYield: { type: Number },
    bookValue: { type: Number },
    sectorAvgPE: { type: Number },
  },
  reasoning: { type: String },
  anomalyDetected: { type: Boolean, default: false },
  anomalyDescription: { type: String },
  generatedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
});

RecommendationSchema.index({ symbol: 1, generatedAt: -1 });

export const Recommendation = model<IRecommendation>('Recommendation', RecommendationSchema);
