"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCache = exports.getApiStatus = exports.getStockSuggestions = exports.validateStockSymbol = exports.getNepseIndex = exports.getNepseCompanyList = exports.getNepseTopLosers = exports.getNepseTopGainers = exports.getNepsePriceVolume = exports.getNepseLiveMarket = exports.getNepseSummary = exports.getNepseHealth = void 0;
const axios_1 = __importStar(require("axios"));
const NEPSE_BASE_URL = process.env.NEPSE_REST_BASE_URL || 'https://nepseapi.surajrimal.dev';
const NEPSE_CACHE_TTL = (parseInt(process.env.NEPSE_CACHE_TTL_SECONDS || '30', 10)) * 1000;
const REQUEST_TIMEOUT = 10000; // 10 seconds
// In-memory cache
const cache = new Map();
const isCacheValid = (key) => {
    const entry = cache.get(key);
    if (!entry)
        return false;
    const now = Date.now();
    const isValid = now - entry.timestamp < NEPSE_CACHE_TTL;
    return isValid;
};
const getFromCache = (key) => {
    const entry = cache.get(key);
    if (entry && isCacheValid(key)) {
        return entry.data;
    }
    return null;
};
const setCache = (key, data) => {
    cache.set(key, {
        data,
        timestamp: Date.now(),
        source: 'live',
    });
};
const axiosInstance = axios_1.default.create({
    baseURL: NEPSE_BASE_URL,
    timeout: REQUEST_TIMEOUT,
    headers: {
        'User-Agent': 'NEPSE-Smart-Advisor/1.0',
    },
});
// Track API health
let lastSuccessTime = null;
let lastErrorTime = null;
const updateHealthStatus = (success) => {
    if (success) {
        lastSuccessTime = Date.now();
    }
    else {
        lastErrorTime = Date.now();
    }
};
const getNepseHealth = async () => {
    try {
        const cached = getFromCache('nepse_health');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/health');
        setCache('nepse_health', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Health check failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseHealth = getNepseHealth;
const getNepseSummary = async () => {
    try {
        const cached = getFromCache('nepse_summary');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/Summary');
        setCache('nepse_summary', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Summary fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseSummary = getNepseSummary;
const getNepseLiveMarket = async () => {
    try {
        const cached = getFromCache('nepse_live_market');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/LiveMarket');
        setCache('nepse_live_market', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Live market fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseLiveMarket = getNepseLiveMarket;
const getNepsePriceVolume = async () => {
    try {
        const cached = getFromCache('nepse_price_volume');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/PriceVolume');
        setCache('nepse_price_volume', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Price volume fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepsePriceVolume = getNepsePriceVolume;
const getNepseTopGainers = async () => {
    try {
        const cached = getFromCache('nepse_top_gainers');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/TopGainers');
        setCache('nepse_top_gainers', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Top gainers fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseTopGainers = getNepseTopGainers;
const getNepseTopLosers = async () => {
    try {
        const cached = getFromCache('nepse_top_losers');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/TopLosers');
        setCache('nepse_top_losers', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Top losers fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseTopLosers = getNepseTopLosers;
const getNepseCompanyList = async () => {
    try {
        const cached = getFromCache('nepse_company_list');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/CompanyList');
        setCache('nepse_company_list', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Company list fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseCompanyList = getNepseCompanyList;
const getNepseIndex = async () => {
    try {
        const cached = getFromCache('nepse_index');
        if (cached) {
            return {
                success: true,
                data: cached,
                source: 'cached',
                timestamp: new Date().toISOString(),
            };
        }
        const response = await axiosInstance.get('/NepseIndex');
        setCache('nepse_index', response.data);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Index fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getNepseIndex = getNepseIndex;
const validateStockSymbol = async (symbol) => {
    try {
        const response = await axiosInstance.get(`/validate/stock/${symbol}`);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Validation failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.validateStockSymbol = validateStockSymbol;
const getStockSuggestions = async (symbol) => {
    try {
        const response = await axiosInstance.get(`/validate/suggestions/stock/${symbol}`);
        updateHealthStatus(true);
        return {
            success: true,
            data: response.data,
            source: 'live',
            timestamp: new Date().toISOString(),
        };
    }
    catch (error) {
        updateHealthStatus(false);
        const errorMsg = error instanceof axios_1.AxiosError ? error.message : 'Unknown error';
        return {
            success: false,
            error: `Suggestions fetch failed: ${errorMsg}`,
            source: 'unavailable',
            timestamp: new Date().toISOString(),
        };
    }
};
exports.getStockSuggestions = getStockSuggestions;
const getApiStatus = () => {
    const isHealthy = lastSuccessTime && (!lastErrorTime || lastSuccessTime > lastErrorTime);
    const timeSinceLastSuccess = lastSuccessTime ? Date.now() - lastSuccessTime : null;
    const timeSinceLastError = lastErrorTime ? Date.now() - lastErrorTime : null;
    return {
        isHealthy: isHealthy || lastSuccessTime !== null,
        lastSuccessTime: lastSuccessTime ? new Date(lastSuccessTime).toISOString() : null,
        lastErrorTime: lastErrorTime ? new Date(lastErrorTime).toISOString() : null,
        timeSinceLastSuccess,
        timeSinceLastError,
        cacheSize: cache.size,
    };
};
exports.getApiStatus = getApiStatus;
const clearCache = () => {
    cache.clear();
};
exports.clearCache = clearCache;
