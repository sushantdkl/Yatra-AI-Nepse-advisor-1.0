"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.populateDatabase = exports.createTodayPriceFromRealData = void 0;
const Stock_1 = require("../models/Stock");
const StockPrice_1 = require("../models/StockPrice");
const merolaganiScraper_1 = require("../scrapers/merolaganiScraper");
const nepseAlphaScraper_1 = require("../scrapers/nepseAlphaScraper");
// Fetch real price data and create today's price record
const createTodayPriceFromRealData = async (symbol, realData) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        // Check if price for today already exists
        let existingPrice = await StockPrice_1.StockPrice.findOne({ symbol, date: today });
        if (existingPrice) {
            return existingPrice;
        }
        // Get yesterday's close for comparison
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const previousRecord = await StockPrice_1.StockPrice.findOne({ symbol, date: yesterday });
        const prevClose = previousRecord?.close || realData.open || realData.ltp || 0;
        const priceRecord = new StockPrice_1.StockPrice({
            symbol,
            date: today,
            open: realData.open || realData.ltp || 0,
            high: realData.high || realData.ltp || 0,
            low: realData.low || realData.ltp || 0,
            close: realData.ltp || realData.close || 0,
            volume: realData.volume || 0,
            turnover: (realData.ltp || 0) * (realData.volume || 0),
            transactions: Math.floor((realData.volume || 0) / 20),
            prevClose,
            priceChange: (realData.ltp || 0) - prevClose,
            percentChange: ((realData.ltp || 0) - prevClose) / prevClose * 100,
        });
        await priceRecord.save();
        return priceRecord;
    }
    catch (err) {
        console.error(`Error creating price record for ${symbol}:`, err);
        return null;
    }
};
exports.createTodayPriceFromRealData = createTodayPriceFromRealData;
const populateDatabase = async () => {
    console.log('Starting data population...');
    // Try to fetch real data from multiple sources
    let realStocks = [];
    console.log('Attempting to fetch real data from NEPSE official API...');
    realStocks = await (0, merolaganiScraper_1.fetchNepseOfficialData)();
    if (realStocks.length === 0) {
        console.log('No data from NEPSE API, trying Merolagani...');
        realStocks = await (0, merolaganiScraper_1.fetchMerolaganiData)();
    }
    if (realStocks.length === 0) {
        console.log('No data from Merolagani, trying NepseAlpha...');
        const alphaData = await (0, nepseAlphaScraper_1.fetchNepseAlphaData)();
        realStocks = alphaData.map((s) => ({
            symbol: s.symbol,
            name: s.name,
            ltp: s.price,
            close: s.price,
            open: s.price,
            high: s.price,
            low: s.price,
            volume: s.volume,
            change: s.change,
            percentChange: s.changePercent,
            sector: s.sector,
        }));
    }
    if (realStocks.length === 0) {
        throw new Error('No real-time data available from NEPSE, Merolagani, or NepseAlpha. ' +
            'Mock data is disabled by configuration.');
    }
    console.log(`Using real data from live source (${realStocks.length} stocks)`);
    for (const stockData of realStocks) {
        try {
            await Stock_1.Stock.findOneAndUpdate({ symbol: stockData.symbol }, {
                $set: {
                    symbol: stockData.symbol,
                    name: stockData.name || stockData.symbol,
                    sector: stockData.sector || 'Others',
                    isActive: true,
                },
            }, { upsert: true, new: true });
            await (0, exports.createTodayPriceFromRealData)(stockData.symbol, stockData);
        }
        catch (err) {
            console.error(`Error processing stock ${stockData.symbol}:`, err);
        }
    }
    console.log(`Database updated with ${realStocks.length} real stocks from live source`);
};
exports.populateDatabase = populateDatabase;
