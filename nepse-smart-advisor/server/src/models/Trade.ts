import { Schema, model, Document } from 'mongoose';
import { TradePriceSource } from '../types/marketData';

export type TradeSide = 'BUY' | 'SELL';

export interface ITrade extends Document {
  userId: string;
  symbol: string;
  side: TradeSide;
  quantity: number;
  price: number;
  grossAmount: number;
  realizedProfitLoss: number;
  priceSource: TradePriceSource;
  kathmanduTime: string;
  createdAt: Date;
  updatedAt: Date;
}

const TradeSchema = new Schema<ITrade>(
  {
    userId: { type: String, required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, index: true },
    side: { type: String, enum: ['BUY', 'SELL'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    grossAmount: { type: Number, required: true, min: 0 },
    realizedProfitLoss: { type: Number, default: 0 },
    priceSource: {
      type: String,
      enum: ['live', 'cached', 'fallback', 'unavailable', 'practice'],
      required: true,
    },
    kathmanduTime: { type: String, required: true },
  },
  { timestamps: true }
);

TradeSchema.index({ userId: 1, createdAt: -1 });

export const Trade = model<ITrade>('Trade', TradeSchema);
