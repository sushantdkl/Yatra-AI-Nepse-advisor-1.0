"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateTechnicalScore = exports.calculateVolumeMA = exports.calculateBollingerBands = exports.calculateMACD = exports.calculateRSI = exports.calculateEMA = exports.calculateSMA = void 0;
const StockPrice_1 = require("../models/StockPrice");
// Simple moving average of the last `period` values
const calculateSMA = (prices, period) => {
    if (period <= 0 || prices.length < period)
        return NaN;
    const slice = prices.slice(-period);
    const sum = slice.reduce((acc, v) => acc + v, 0);
    return sum / period;
};
exports.calculateSMA = calculateSMA;
// Exponential moving average of the series, returning the latest value
const calculateEMA = (prices, period) => {
    if (period <= 0 || prices.length === 0)
        return NaN;
    const k = 2 / (period + 1);
    let ema = prices[0];
    for (let i = 1; i < prices.length; i++) {
        ema = prices[i] * k + ema * (1 - k);
    }
    return ema;
};
exports.calculateEMA = calculateEMA;
// RSI between 0-100 (latest value)
const calculateRSI = (prices, period = 14) => {
    if (prices.length <= period)
        return 50;
    let gainSum = 0;
    let lossSum = 0;
    for (let i = 1; i <= period; i++) {
        const diff = prices[i] - prices[i - 1];
        if (diff >= 0)
            gainSum += diff;
        else
            lossSum -= diff;
    }
    let avgGain = gainSum / period;
    let avgLoss = lossSum / period;
    for (let i = period + 1; i < prices.length; i++) {
        const diff = prices[i] - prices[i - 1];
        if (diff >= 0) {
            avgGain = (avgGain * (period - 1) + diff) / period;
            avgLoss = (avgLoss * (period - 1)) / period;
        }
        else {
            avgGain = (avgGain * (period - 1)) / period;
            avgLoss = (avgLoss * (period - 1) - diff) / period;
        }
    }
    if (avgLoss === 0)
        return 100;
    const rs = avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);
    return Math.max(0, Math.min(100, rsi));
};
exports.calculateRSI = calculateRSI;
// MACD = EMA12 - EMA26, Signal = EMA9 of MACD (latest values)
const calculateMACD = (prices) => {
    if (prices.length < 26) {
        return { macd: 0, signal: 0, histogram: 0 };
    }
    const ema12Series = [];
    const ema26Series = [];
    let ema12 = prices[0];
    let ema26 = prices[0];
    const k12 = 2 / (12 + 1);
    const k26 = 2 / (26 + 1);
    for (let i = 0; i < prices.length; i++) {
        if (i === 0) {
            ema12 = prices[i];
            ema26 = prices[i];
        }
        else {
            ema12 = prices[i] * k12 + ema12 * (1 - k12);
            ema26 = prices[i] * k26 + ema26 * (1 - k26);
        }
        ema12Series.push(ema12);
        ema26Series.push(ema26);
    }
    const macdSeries = ema12Series.map((v, i) => v - ema26Series[i]);
    const signal = (0, exports.calculateEMA)(macdSeries, 9);
    const macd = macdSeries[macdSeries.length - 1];
    const histogram = macd - signal;
    return { macd, signal, histogram };
};
exports.calculateMACD = calculateMACD;
// Bollinger Bands based on last `period` closes (latest band values)
const calculateBollingerBands = (prices, period = 20) => {
    if (prices.length < period) {
        return { upper: NaN, middle: NaN, lower: NaN };
    }
    const slice = prices.slice(-period);
    const middle = (0, exports.calculateSMA)(slice, period);
    const variance = slice.reduce((acc, p) => acc + (p - middle) ** 2, 0) / period;
    const std = Math.sqrt(variance);
    const upper = middle + 2 * std;
    const lower = middle - 2 * std;
    return { upper, middle, lower };
};
exports.calculateBollingerBands = calculateBollingerBands;
const calculateVolumeMA = (volumes, period = 20) => {
    return (0, exports.calculateSMA)(volumes, period);
};
exports.calculateVolumeMA = calculateVolumeMA;
// Generate a 0-100 technical score based on multiple indicators
const generateTechnicalScore = async (symbol) => {
    const prices = await StockPrice_1.StockPrice.find({ symbol })
        .sort({ date: -1 })
        .limit(200)
        .lean();
    if (prices.length < 30)
        return 50; // neutral when insufficient data
    const closes = prices
        .map((p) => p.close)
        .filter((v) => typeof v === 'number' && !Number.isNaN(v))
        .reverse();
    const volumes = prices
        .map((p) => p.volume ?? 0)
        .filter((v) => typeof v === 'number' && !Number.isNaN(v))
        .reverse();
    const latestPrice = closes[closes.length - 1];
    const rsi = (0, exports.calculateRSI)(closes, 14);
    const { macd, signal } = (0, exports.calculateMACD)(closes);
    const ma50 = (0, exports.calculateSMA)(closes, 50);
    const ma200 = (0, exports.calculateSMA)(closes, 200);
    const { upper, lower, middle } = (0, exports.calculateBollingerBands)(closes, 20);
    const volMA = (0, exports.calculateVolumeMA)(volumes, 20);
    const latestVolume = volumes[volumes.length - 1];
    let score = 0;
    // RSI scoring
    if (rsi < 30)
        score += 20;
    else if (rsi < 50)
        score += 10;
    else if (rsi <= 70)
        score += 5;
    // Price vs moving averages
    if (!Number.isNaN(ma50) && latestPrice > ma50)
        score += 15;
    if (!Number.isNaN(ma200) && latestPrice > ma200)
        score += 15;
    if (!Number.isNaN(ma50) && !Number.isNaN(ma200) && ma50 > ma200)
        score += 20; // golden cross
    // MACD vs signal
    if (macd > signal)
        score += 15;
    // Price near lower Bollinger band (within 20% of band distance)
    if (!Number.isNaN(lower) && !Number.isNaN(middle)) {
        const bandRange = middle - lower;
        if (bandRange > 0 && latestPrice <= lower + bandRange * 0.2) {
            score += 10;
        }
    }
    // Volume above volume moving average
    if (!Number.isNaN(volMA) && latestVolume > volMA)
        score += 5;
    return Math.max(0, Math.min(100, score));
};
exports.generateTechnicalScore = generateTechnicalScore;
