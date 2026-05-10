"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateFundamentalScore = exports.analyzeFundamentals = exports.SECTOR_PE_AVERAGES = void 0;
const Stock_1 = require("../models/Stock");
const StockPrice_1 = require("../models/StockPrice");
exports.SECTOR_PE_AVERAGES = {
    Banking: 12,
    Hydropower: 18,
    Insurance: 15,
    Finance: 10,
    Microfinance: 14,
    Manufacturing: 14,
    Hotels: 14,
    Trading: 14,
    Other: 14,
};
// Return realistic mock fundamentals based on the stock's sector
const analyzeFundamentals = async (symbol) => {
    const stock = await Stock_1.Stock.findOne({ symbol }).lean();
    const sector = stock?.sector || 'Other';
    let pe;
    let eps;
    let dividendYield;
    let bookValue;
    switch (sector) {
        case 'Banking':
            pe = 11.5;
            eps = 35;
            dividendYield = 5;
            bookValue = 220;
            break;
        case 'Hydropower':
            pe = 19;
            eps = 12;
            dividendYield = 2.5;
            bookValue = 160;
            break;
        case 'Insurance':
            pe = 16;
            eps = 24;
            dividendYield = 3.5;
            bookValue = 190;
            break;
        case 'Finance':
            pe = 9;
            eps = 18;
            dividendYield = 3.5;
            bookValue = 160;
            break;
        default:
            pe = 14;
            eps = 15;
            dividendYield = 2.5;
            bookValue = 150;
            break;
    }
    const sectorAvgPE = exports.SECTOR_PE_AVERAGES[sector] ?? exports.SECTOR_PE_AVERAGES.Other;
    return {
        pe,
        eps,
        dividendYield,
        bookValue,
        sectorAvgPE,
    };
};
exports.analyzeFundamentals = analyzeFundamentals;
// Generate a 0-100 fundamental score based on valuation and quality
const generateFundamentalScore = async (symbol) => {
    const fundamentals = await (0, exports.analyzeFundamentals)(symbol);
    const latestPriceDoc = await StockPrice_1.StockPrice.findOne({ symbol }).sort({ date: -1 }).lean();
    const marketPrice = latestPriceDoc?.close ?? fundamentals.bookValue;
    let score = 0;
    // PE vs sector average
    const { pe, sectorAvgPE } = fundamentals;
    if (pe < sectorAvgPE * 0.9)
        score += 25; // clearly undervalued
    else if (pe <= sectorAvgPE * 1.1)
        score += 15; // fair value
    else
        score += 5; // expensive
    // EPS positive and (mock) growing
    if (fundamentals.eps > 0)
        score += 25;
    // Dividend yield
    if (fundamentals.dividendYield > 5)
        score += 30;
    else if (fundamentals.dividendYield > 3)
        score += 20;
    // Book value vs market price
    if (fundamentals.bookValue > marketPrice)
        score += 20;
    return Math.max(0, Math.min(100, score));
};
exports.generateFundamentalScore = generateFundamentalScore;
