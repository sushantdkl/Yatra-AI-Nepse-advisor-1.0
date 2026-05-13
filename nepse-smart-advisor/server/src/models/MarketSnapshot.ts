import { Schema, model, Document } from 'mongoose';

export interface IMarketSnapshot extends Document {
  key: string;
  data: unknown;
  provider: string;
  fetchedAt: Date;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MarketSnapshotSchema = new Schema<IMarketSnapshot>(
  {
    key: { type: String, required: true, unique: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    provider: { type: String, default: 'unknown' },
    fetchedAt: { type: Date, required: true, default: Date.now },
    lastError: { type: String },
  },
  { timestamps: true }
);

export const MarketSnapshot = model<IMarketSnapshot>('MarketSnapshot', MarketSnapshotSchema);
