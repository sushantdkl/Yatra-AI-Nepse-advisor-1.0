"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchNepseAlphaData = void 0;
const axios_1 = __importDefault(require("axios"));
// Fetch from NepseAlpha if available
const fetchNepseAlphaData = async () => {
    try {
        const endpoints = [
            'https://api.nepsealpha.com/api/stocks',
            'https://nepsealpha.com/api/stocks',
            'https://www.nepsealpha.com/api/stocks',
        ];
        for (const endpoint of endpoints) {
            try {
                const response = await axios_1.default.get(endpoint, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    },
                    timeout: 8000,
                });
                const stocks = [];
                const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
                if (Array.isArray(data) && data.length > 0) {
                    data.forEach((item) => {
                        try {
                            const symbol = item.symbol?.toUpperCase();
                            const price = item.price || item.ltp || 0;
                            if (symbol && price > 0) {
                                stocks.push({
                                    symbol,
                                    name: item.name || symbol,
                                    price,
                                    change: item.change || 0,
                                    changePercent: item.changePercent || 0,
                                    volume: item.volume || 0,
                                    sector: item.sector || '',
                                });
                            }
                        }
                        catch (err) {
                            // skip
                        }
                    });
                    if (stocks.length > 0) {
                        console.log(`Fetched ${stocks.length} stocks from NepseAlpha`);
                        return stocks;
                    }
                }
            }
            catch (err) {
                // Try next endpoint
                continue;
            }
        }
        return [];
    }
    catch (err) {
        console.error('Error fetching NepseAlpha data:', err instanceof Error ? err.message : err);
        return [];
    }
};
exports.fetchNepseAlphaData = fetchNepseAlphaData;
