"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateInstitutionalAlert = exports.detectInstitutionalBuying = exports.INSTITUTIONAL_BROKERS = void 0;
const Floorsheet_1 = require("../models/Floorsheet");
exports.INSTITUTIONAL_BROKERS = [
    '58',
    '58A',
    '34',
    '34A',
    '45',
    '45A',
    '51',
    '51A',
    '28',
    '28A',
];
const detectInstitutionalBuying = async (symbol, date) => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    const trades = await Floorsheet_1.Floorsheet.find({
        symbol,
        date: { $gte: start, $lte: end },
    }).lean();
    const totalVolume = trades.reduce((sum, t) => sum + (t.quantity || 0), 0);
    const institutionalVolume = trades
        .filter((t) => exports.INSTITUTIONAL_BROKERS.includes(String(t.buyerBroker)))
        .reduce((sum, t) => sum + (t.quantity || 0), 0);
    const institutionalBuyPercent = totalVolume
        ? (institutionalVolume / totalVolume) * 100
        : 0;
    return {
        detected: institutionalVolume > 0,
        institutionalBuyPercent,
        totalVolume,
        institutionalVolume,
    };
};
exports.detectInstitutionalBuying = detectInstitutionalBuying;
const generateInstitutionalAlert = async (symbol) => {
    const today = new Date();
    const data = await (0, exports.detectInstitutionalBuying)(symbol, today);
    if (!data.detected || data.institutionalBuyPercent < 20) {
        return '';
    }
    return `Significant institutional buying detected for ${symbol}: ${data.institutionalBuyPercent.toFixed(2)}% of today's volume.`;
};
exports.generateInstitutionalAlert = generateInstitutionalAlert;
