import { Schema, model, Document } from 'mongoose';

export interface PortfolioHolding {
  symbol: string;
  quantity: number;
  averageBuyPrice: number;
  realizedProfitLoss: number;
}

export interface IPortfolio extends Document {
  userId: string;
  displayName: string;
  balance: number;
  startingBalance: number;
  holdings: PortfolioHolding[];
  realizedProfitLoss: number;
  createdAt: Date;
  updatedAt: Date;
}

const HoldingSchema = new Schema<PortfolioHolding>(
  {
    symbol: { type: String, required: true, uppercase: true },
    quantity: { type: Number, required: true, min: 0 },
    averageBuyPrice: { type: Number, required: true, min: 0 },
    realizedProfitLoss: { type: Number, default: 0 },
  },
  { _id: false }
);

const PortfolioSchema = new Schema<IPortfolio>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, default: 'Yatra Demo Trader' },
    balance: { type: Number, required: true, default: 1_000_000 },
    startingBalance: { type: Number, required: true, default: 1_000_000 },
    holdings: { type: [HoldingSchema], default: [] },
    realizedProfitLoss: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Portfolio = model<IPortfolio>('Portfolio', PortfolioSchema);
