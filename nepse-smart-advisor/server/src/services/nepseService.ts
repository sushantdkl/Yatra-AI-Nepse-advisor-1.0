import axios, { AxiosError } from 'axios';

const NEPSE_BASE_URL = process.env.NEPSE_REST_BASE_URL || 'https://nepseapi.surajrimal.dev';
const NEPSE_CACHE_TTL = (parseInt(process.env.NEPSE_CACHE_TTL_SECONDS || '30', 10)) * 1000;
const REQUEST_TIMEOUT = 10000; // 10 seconds

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  source: 'live' | 'cached';
}

// In-memory cache
const cache = new Map<string, CacheEntry<any>>();

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  source: 'live' | 'cached' | 'fallback' | 'unavailable';
  error?: string;
  timestamp: string;
}

const isCacheValid = (key: string): boolean => {
  const entry = cache.get(key);
  if (!entry) return false;
  const now = Date.now();
  const isValid = now - entry.timestamp < NEPSE_CACHE_TTL;
  return isValid;
};

const getFromCache = <T>(key: string): T | null => {
  const entry = cache.get(key);
  if (entry && isCacheValid(key)) {
    return entry.data;
  }
  return null;
};

const setCache = <T>(key: string, data: T): void => {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    source: 'live',
  });
};

const axiosInstance = axios.create({
  baseURL: NEPSE_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'User-Agent': 'NEPSE-Smart-Advisor/1.0',
  },
});

// Track API health
let lastSuccessTime: number | null = null;
let lastErrorTime: number | null = null;

const updateHealthStatus = (success: boolean) => {
  if (success) {
    lastSuccessTime = Date.now();
  } else {
    lastErrorTime = Date.now();
  }
};

export const getNepseHealth = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Health check failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseSummary = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Summary fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseLiveMarket = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Live market fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepsePriceVolume = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Price volume fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseTopGainers = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Top gainers fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseTopLosers = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Top losers fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseCompanyList = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Company list fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getNepseIndex = async (): Promise<ApiResponse<any>> => {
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
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Index fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const validateStockSymbol = async (symbol: string): Promise<ApiResponse<any>> => {
  try {
    const response = await axiosInstance.get(`/validate/stock/${symbol}`);
    updateHealthStatus(true);

    return {
      success: true,
      data: response.data,
      source: 'live',
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Validation failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getStockSuggestions = async (symbol: string): Promise<ApiResponse<any>> => {
  try {
    const response = await axiosInstance.get(`/validate/suggestions/stock/${symbol}`);
    updateHealthStatus(true);

    return {
      success: true,
      data: response.data,
      source: 'live',
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    updateHealthStatus(false);
    const errorMsg = error instanceof AxiosError ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Suggestions fetch failed: ${errorMsg}`,
      source: 'unavailable',
      timestamp: new Date().toISOString(),
    };
  }
};

export const getApiStatus = () => {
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

export const clearCache = () => {
  cache.clear();
};
