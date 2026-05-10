"use strict";
// Fallback mock data for NEPSE - Used when live API is unavailable
// This is for demonstration/testing only - real data comes from https://nepseapi.surajrimal.dev
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockStockSuggestions = exports.mockValidateStock = exports.mockPriceVolume = exports.mockNepseIndex = exports.mockCompanyList = exports.mockTopLosers = exports.mockTopGainers = exports.mockLiveMarket = exports.mockNepseSummary = void 0;
exports.mockNepseSummary = {
    totalMarketVolume: 10500000,
    totalMarketValue: 45000000000,
    nepseIndex: 1945.32,
    indexChange: 12.45,
    indexChangePercent: 0.65,
    statusMessage: 'Live Updates',
    time: new Date().toISOString(),
};
exports.mockLiveMarket = [
    {
        symbol: 'NABIL',
        companyName: 'Nabil Bank Limited',
        openPrice: 1945.00,
        highPrice: 1955.00,
        lowPrice: 1920.00,
        lastUpdatedPrice: 1950.00,
        closingPrice: 1948.00,
        totalVolume: 250000,
        totalTradedValue: 486000000,
        change: 5.00,
        changePercent: 0.26,
    },
    {
        symbol: 'EBL',
        companyName: 'Everest Bank Limited',
        openPrice: 612.00,
        highPrice: 620.00,
        lowPrice: 605.00,
        lastUpdatedPrice: 618.00,
        closingPrice: 615.00,
        totalVolume: 180000,
        totalTradedValue: 110000000,
        change: 3.00,
        changePercent: 0.49,
    },
    {
        symbol: 'SBI',
        companyName: 'Siddhartha Bank Limited',
        openPrice: 445.00,
        highPrice: 450.00,
        lowPrice: 440.00,
        lastUpdatedPrice: 448.00,
        closingPrice: 446.00,
        totalVolume: 350000,
        totalTradedValue: 155000000,
        change: 1.00,
        changePercent: 0.22,
    },
    {
        symbol: 'KBL',
        companyName: 'Kumari Bank Limited',
        openPrice: 280.00,
        highPrice: 285.00,
        lowPrice: 275.00,
        lastUpdatedPrice: 283.00,
        closingPrice: 282.00,
        totalVolume: 420000,
        totalTradedValue: 118000000,
        change: 3.00,
        changePercent: 1.08,
    },
    {
        symbol: 'CCBL',
        companyName: 'Citizen Bank International Limited',
        openPrice: 298.00,
        highPrice: 305.00,
        lowPrice: 295.00,
        lastUpdatedPrice: 302.00,
        closingPrice: 300.00,
        totalVolume: 380000,
        totalTradedValue: 114000000,
        change: 2.00,
        changePercent: 0.67,
    },
];
exports.mockTopGainers = [
    {
        symbol: 'KBL',
        companyName: 'Kumari Bank Limited',
        lastUpdatedPrice: 283.00,
        changePercent: 1.08,
        change: 3.00,
    },
    {
        symbol: 'CCBL',
        companyName: 'Citizen Bank International Limited',
        lastUpdatedPrice: 302.00,
        changePercent: 0.67,
        change: 2.00,
    },
    {
        symbol: 'EBL',
        companyName: 'Everest Bank Limited',
        lastUpdatedPrice: 618.00,
        changePercent: 0.49,
        change: 3.00,
    },
];
exports.mockTopLosers = [
    {
        symbol: 'NBB',
        companyName: 'Nepal Building and Construction',
        lastUpdatedPrice: 145.00,
        changePercent: -1.35,
        change: -2.00,
    },
    {
        symbol: 'GDH',
        companyName: 'Golden Dynasties Hotel',
        lastUpdatedPrice: 198.00,
        changePercent: -0.50,
        change: -1.00,
    },
    {
        symbol: 'RBB',
        companyName: 'Rastriya Banijya Bank',
        lastUpdatedPrice: 456.00,
        changePercent: -0.22,
        change: -1.00,
    },
];
exports.mockCompanyList = [
    { symbol: 'NABIL', companyName: 'Nabil Bank Limited', sector: 'Bank' },
    { symbol: 'EBL', companyName: 'Everest Bank Limited', sector: 'Bank' },
    { symbol: 'SBI', companyName: 'Siddhartha Bank Limited', sector: 'Bank' },
    { symbol: 'KBL', companyName: 'Kumari Bank Limited', sector: 'Bank' },
    { symbol: 'CCBL', companyName: 'Citizen Bank International Limited', sector: 'Bank' },
    { symbol: 'NBB', companyName: 'Nepal Building and Construction', sector: 'Non-Classif' },
    { symbol: 'GDH', companyName: 'Golden Dynasties Hotel', sector: 'Tourism' },
    { symbol: 'RBB', companyName: 'Rastriya Banijya Bank', sector: 'Bank' },
    { symbol: 'ADBL', companyName: 'Agriculture Development Bank', sector: 'Bank' },
    { symbol: 'BOKL', companyName: 'Bank of Kathmandu', sector: 'Bank' },
];
exports.mockNepseIndex = {
    nepseIndex: 1945.32,
    previousIndex: 1932.87,
    change: 12.45,
    changePercent: 0.65,
    timestamp: new Date().toISOString(),
};
exports.mockPriceVolume = [
    {
        symbol: 'NABIL',
        volume: 250000,
        value: 486000000,
        price: 1950.00,
    },
    {
        symbol: 'SBI',
        volume: 350000,
        value: 155000000,
        price: 448.00,
    },
    {
        symbol: 'EBL',
        volume: 180000,
        value: 110000000,
        price: 618.00,
    },
    {
        symbol: 'KBL',
        volume: 420000,
        value: 118000000,
        price: 283.00,
    },
];
const mockValidateStock = (symbol) => ({
    valid: true,
    symbol: symbol.toUpperCase(),
    message: `${symbol.toUpperCase()} is a valid stock symbol`,
});
exports.mockValidateStock = mockValidateStock;
const mockStockSuggestions = (partial) => {
    const allSymbols = ['NABIL', 'EBL', 'SBI', 'KBL', 'CCBL', 'NBB', 'GDH', 'RBB', 'ADBL', 'BOKL'];
    return allSymbols.filter((s) => s.startsWith(partial.toUpperCase())).slice(0, 5);
};
exports.mockStockSuggestions = mockStockSuggestions;
