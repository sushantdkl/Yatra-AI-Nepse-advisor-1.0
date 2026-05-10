import { Schema, model, Document } from 'mongoose';

export type Sector =
  | 'Banking'
  | 'Hydropower'
  | 'Insurance'
  | 'Finance'
  | 'Microfinance'
  | 'Manufacturing'
  | 'Hotels'
  | 'Trading'
  | 'Other';

export interface IStock extends Document {
  symbol: string;
  name: string;
  sector: Sector;
  listedShares?: number;
  paidUpValue: number;
  marketCap: number;
  isActive: boolean;
  lastUpdated?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StockSchema = new Schema<IStock>(
  {
    symbol: { type: String, unique: true, required: true, uppercase: true },
    name: { type: String, required: true },
    sector: {
      type: String,
      enum: [
        'Banking',
        'Hydropower',
        'Insurance',
        'Finance',
        'Microfinance',
        'Manufacturing',
        'Hotels',
        'Trading',
        'Other',
      ],
      required: true,
    },
    listedShares: { type: Number },
    paidUpValue: { type: Number, default: 100 },
    marketCap: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Stock = model<IStock>('Stock', StockSchema);
