import { Schema, model, Document } from 'mongoose';

export interface IWatchlistItem extends Document {
  userId: string;
  symbol: string;
  addedAt: Date;
  alertsEnabled: boolean;
  targetBuyPrice?: number;
  targetSellPrice?: number;
}

export type IWatchlist = IWatchlistItem;

const WatchlistSchema = new Schema<IWatchlistItem>({
  userId: { type: String, required: true },
  symbol: { type: String, required: true },
  addedAt: { type: Date, default: Date.now },
  alertsEnabled: { type: Boolean, default: true },
  targetBuyPrice: { type: Number },
  targetSellPrice: { type: Number },
});

WatchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true });

export const Watchlist = model<IWatchlistItem>('Watchlist', WatchlistSchema);
