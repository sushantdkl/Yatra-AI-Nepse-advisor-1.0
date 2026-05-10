"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCacheEndpoint = exports.getStatus = exports.getSuggestions = exports.validateSymbol = exports.getIndex = exports.getCompanies = exports.getTopLosers = exports.getTopGainers = exports.getPriceVolume = exports.getLiveMarket = exports.getSummary = exports.getHealth = void 0;
const nepseService_1 = require("../services/nepseService");
const mockNepseData_1 = require("../data/mockNepseData");
const ENABLE_MOCK_DATA = process.env.ENABLE_MOCK_NEPSE_DATA === 'true';
const getHealth = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseHealth)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: { status: 'ok', message: 'Running on fallback data' },
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Health check failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getHealth = getHealth;
const getSummary = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseSummary)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockNepseSummary,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Summary fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getSummary = getSummary;
const getLiveMarket = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseLiveMarket)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockLiveMarket,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Live market fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getLiveMarket = getLiveMarket;
const getPriceVolume = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepsePriceVolume)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockPriceVolume,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Price volume fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getPriceVolume = getPriceVolume;
const getTopGainers = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseTopGainers)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockTopGainers,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Top gainers fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getTopGainers = getTopGainers;
const getTopLosers = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseTopLosers)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockTopLosers,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Top losers fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getTopLosers = getTopLosers;
const getCompanies = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseCompanyList)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockCompanyList,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Company list fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getCompanies = getCompanies;
const getIndex = async (req, res) => {
    try {
        const result = await (0, nepseService_1.getNepseIndex)();
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: mockNepseData_1.mockNepseIndex,
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Index fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getIndex = getIndex;
const validateSymbol = async (req, res) => {
    try {
        const { symbol } = req.params;
        if (!symbol) {
            return res.status(400).json({
                success: false,
                error: 'Symbol parameter required',
                timestamp: new Date().toISOString(),
            });
        }
        const result = await (0, nepseService_1.validateStockSymbol)(symbol);
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: (0, mockNepseData_1.mockValidateStock)(symbol),
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Validation failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.validateSymbol = validateSymbol;
const getSuggestions = async (req, res) => {
    try {
        const { symbol } = req.params;
        if (!symbol) {
            return res.status(400).json({
                success: false,
                error: 'Symbol parameter required',
                timestamp: new Date().toISOString(),
            });
        }
        const result = await (0, nepseService_1.getStockSuggestions)(symbol);
        if (!result.success && ENABLE_MOCK_DATA) {
            return res.json({
                success: true,
                data: (0, mockNepseData_1.mockStockSuggestions)(symbol),
                source: 'fallback',
                timestamp: new Date().toISOString(),
            });
        }
        res.json(result);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Suggestions fetch failed',
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getSuggestions = getSuggestions;
const getStatus = async (req, res) => {
    try {
        const status = (0, nepseService_1.getApiStatus)();
        res.json({
            success: true,
            data: status,
            timestamp: new Date().toISOString(),
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Status fetch failed',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.getStatus = getStatus;
const clearCacheEndpoint = async (req, res) => {
    try {
        (0, nepseService_1.clearCache)();
        res.json({
            success: true,
            message: 'Cache cleared',
            timestamp: new Date().toISOString(),
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: 'Cache clear failed',
            timestamp: new Date().toISOString(),
        });
    }
};
exports.clearCacheEndpoint = clearCacheEndpoint;
