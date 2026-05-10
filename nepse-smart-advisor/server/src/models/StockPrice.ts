import { Schema, model, Document } from 'mongoose';

export interface IStockPrice extends Document {
	symbol: string;
	date: Date;
	open?: number;
	high?: number;
	low?: number;
	close: number;
	volume: number;
	turnover: number;
	transactions: number;
	prevClose?: number;
	priceChange: number;
	percentChange: number;
}

const StockPriceSchema = new Schema<IStockPrice>({
	symbol: { type: String, required: true, ref: 'Stock' },
	date: { type: Date, required: true },
	open: { type: Number },
	high: { type: Number },
	low: { type: Number },
	close: { type: Number, required: true },
	volume: { type: Number, default: 0 },
	turnover: { type: Number, default: 0 },
	transactions: { type: Number, default: 0 },
	prevClose: { type: Number },
	priceChange: { type: Number, default: 0 },
	percentChange: { type: Number, default: 0 },
});

StockPriceSchema.index({ symbol: 1, date: 1 }, { unique: true });

export const StockPrice = model<IStockPrice>('StockPrice', StockPriceSchema);
