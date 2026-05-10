"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Floorsheet = void 0;
const mongoose_1 = require("mongoose");
const FloorsheetSchema = new mongoose_1.Schema({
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
exports.Floorsheet = (0, mongoose_1.model)('Floorsheet', FloorsheetSchema);
