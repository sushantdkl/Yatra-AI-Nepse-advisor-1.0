import { Schema, model, Document } from 'mongoose';

export interface IFloorsheet extends Document {
	date: Date;
	symbol: string;
	buyerBroker?: number;
	sellerBroker?: number;
	quantity?: number;
	rate?: number;
	amount?: number;
	isInstitutionalBuy: boolean;
	isInstitutionalSell: boolean;
}

const FloorsheetSchema = new Schema<IFloorsheet>({
	date: { type: Date, required: true, index: true },
	symbol: { type: String, required: true, index: true },
	buyerBroker: { type: Number },
	sellerBroker: { type: Number },
	quantity: { type: Number },
	rate: { type: Number },
	amount: { type: Number },
	isInstitutionalBuy: { type: Boolean, default: false },
	isInstitutionalSell: { type: Boolean, default: false },
});

FloorsheetSchema.index({ date: 1, symbol: 1 });

export const Floorsheet = model<IFloorsheet>('Floorsheet', FloorsheetSchema);
