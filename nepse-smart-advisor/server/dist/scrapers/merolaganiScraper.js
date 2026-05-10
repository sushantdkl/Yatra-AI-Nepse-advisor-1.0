"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchNepseOfficialData = exports.fetchMerolaganiData = void 0;
const axios_1 = __importDefault(require("axios"));
// Fetch live NEPSE data from alternative sources
const fetchMerolaganiData = async () => {
    try {
        // Try direct Merolagani endpoint
        const response = await axios_1.default.get('https://merolagani.com/api/Company', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Referer': 'https://merolagani.com/',
            },
            timeout: 10000,
        });
        const stocks = [];
        if (Array.isArray(response.data)) {
            response.data.forEach((item) => {
                try {
                    const symbol = item.symbol?.toUpperCase() || item.StockSymbol?.toUpperCase();
                    const ltp = parseFloat(item.ltp) || parseFloat(item.lastTradedPrice) || 0;
                    if (symbol && ltp > 0) {
                        stocks.push({
                            symbol,
                            name: item.name || item.companyName || symbol,
                            ltp,
                            open: parseFloat(item.open) || parseFloat(item.openingPrice) || ltp,
                            high: parseFloat(item.high) || parseFloat(item.highPrice) || ltp,
                            low: parseFloat(item.low) || parseFloat(item.lowPrice) || ltp,
                            close: parseFloat(item.close) || parseFloat(item.closingPrice) || ltp,
                            volume: parseInt(item.volume) || parseInt(item.quantity) || 0,
                            change: parseFloat(item.change) || parseFloat(item.priceChange) || 0,
                            percentChange: parseFloat(item.percentChange) || parseFloat(item.changePercent) || 0,
                            sector: detectSector(symbol),
                        });
                    }
                }
                catch (err) {
                    console.error('Error parsing stock:', err);
                }
            });
        }
        console.log(`Fetched ${stocks.length} stocks from Merolagani API`);
        return stocks;
    }
    catch (err) {
        console.error('Error fetching Merolagani API:', err instanceof Error ? err.message : err);
        return [];
    }
};
exports.fetchMerolaganiData = fetchMerolaganiData;
// Fetch from NEPSE official API
const fetchNepseOfficialData = async () => {
    try {
        // Try nepse.com.np endpoints
        const endpoints = [
            'https://api.nepse.com.np/api/latest/trade/common',
            'https://nepse.com.np/api/stock/tradedSummary',
            'https://www.nepse.com.np/api/stock/tradedSummary',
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
                if (Array.isArray(response.data)) {
                    response.data.forEach((item) => {
                        try {
                            const symbol = item.symbol?.toUpperCase() || item.stockSymbol?.toUpperCase();
                            const ltp = item.ltp || item.closingPrice || item.lastPrice || 0;
                            if (symbol && ltp > 0) {
                                stocks.push({
                                    symbol,
                                    name: item.name || item.companyName || symbol,
                                    ltp,
                                    open: item.openingPrice || item.open || ltp,
                                    high: item.high || item.highPrice || ltp,
                                    low: item.low || item.lowPrice || ltp,
                                    close: item.closingPrice || item.close || ltp,
                                    volume: item.totalTradedQuantity || item.volume || 0,
                                    change: item.change || 0,
                                    percentChange: item.changePercent || item.percentChange || 0,
                                    sector: detectSector(symbol),
                                });
                            }
                        }
                        catch (err) {
                            // skip individual parsing errors
                        }
                    });
                }
                if (stocks.length > 0) {
                    console.log(`Fetched ${stocks.length} stocks from NEPSE official API`);
                    return stocks;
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
        console.error('Error fetching NEPSE official data:', err instanceof Error ? err.message : err);
        return [];
    }
};
exports.fetchNepseOfficialData = fetchNepseOfficialData;
// Map stock symbol to sector
const detectSector = (symbol) => {
    const sectorMap = {
        NABIL: 'Banking',
        SBI: 'Banking',
        NICA: 'Banking',
        BOKL: 'Banking',
        SANIMA: 'Banking',
        NMB: 'Banking',
        MEGA: 'Banking',
        ADBL: 'Banking',
        EBL: 'Banking',
        GBIME: 'Banking',
        SRBL: 'Banking',
        KBL: 'Banking',
        PRVU: 'Banking',
        PCBL: 'Banking',
        NLIC: 'Insurance',
        LICN: 'Insurance',
        NRIC: 'Insurance',
        NHPC: 'Hydropower',
        RURU: 'Hydropower',
        UPPER: 'Hydropower',
        CHCL: 'Hydropower',
        HDL: 'Manufacturing',
        SHIVM: 'Manufacturing',
        NTC: 'Others',
        GLBSL: 'Microfinance',
        NFS: 'Finance',
    };
    return sectorMap[symbol] || 'Others';
};
