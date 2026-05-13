import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { MarketOverview, Recommendation, Stock, AnomalyAlert, InstitutionalAlert } from '../types';
import { stockAPI, recommendationAPI } from '../services/api';
import useSocket from '../hooks/useSocket';
import toast from 'react-hot-toast';

type NepseDataSource = 'live' | 'cached' | 'fallback' | 'unavailable';

const coerceNepseDataSource = (source?: string): NepseDataSource => {
  if (source === 'live' || source === 'cached' || source === 'fallback' || source === 'unavailable') return source;
  return 'unavailable';
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const anyError = error as any;
  return anyError?.response?.data?.message || anyError?.message || fallback;
};

const rowToStock = (row: any): Stock | null => {
  const symbol = String(row?.symbol || row?.stockSymbol || row?.securitySymbol || '').toUpperCase();
  if (!symbol) return null;
  const price = Number(row?.lastUpdatedPrice || row?.lastTradedPrice || row?.ltp || row?.price || 0);
  const priceChange = Number(row?.change || row?.priceChange || row?.difference || 0);
  const percentChange = Number(row?.changePercent || row?.percentChange || row?.perChange || 0);
  const volume = Number(row?.totalVolume || row?.volume || row?.quantity || 0);
  const turnover = Number(row?.totalTradedValue || row?.turnover || price * volume || 0);
  const date = row?.lastUpdated || row?.timestamp || new Date().toISOString();

  return {
    symbol,
    name: String(row?.companyName || row?.name || symbol),
    sector: String(row?.sector || 'Others'),
    isActive: true,
    currentPrice: price,
    priceChange,
    percentChange,
    volume,
    latestPrice: {
      symbol,
      date,
      open: Number(row?.open || row?.openPrice || price),
      high: Number(row?.high || row?.highPrice || price),
      low: Number(row?.low || row?.lowPrice || price),
      close: price,
      volume,
      turnover,
      priceChange,
      percentChange,
    },
  };
};

interface MarketState {
  marketOverview: MarketOverview | null;
  stocks: Stock[];
  recommendations: Recommendation[];
  anomalies: AnomalyAlert[];
  institutionalAlerts: InstitutionalAlert[];
  livePrices: Record<string, { price: number; change: number; changePercent: number }>;
  loading: boolean;
  error?: string | null;
  nepseDataSource?: NepseDataSource;
  nepseProvider?: string;
  nepseLastUpdate?: string;
}

interface MarketContextValue extends MarketState {
  refreshData: () => Promise<void>;
}

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_OVERVIEW'; payload: MarketOverview }
  | { type: 'SET_STOCKS'; payload: Stock[] }
  | { type: 'SET_RECOMMENDATIONS'; payload: Recommendation[] }
  | { type: 'ADD_ANOMALY'; payload: AnomalyAlert }
  | { type: 'ADD_INSTITUTIONAL_ALERT'; payload: InstitutionalAlert }
  | {
      type: 'UPDATE_LIVE_PRICES';
      payload: Record<string, { price: number; change: number; changePercent: number }>;
    }
  | { type: 'SET_NEPSE_DATA_SOURCE'; payload: NepseDataSource }
  | { type: 'SET_NEPSE_PROVIDER'; payload?: string }
  | { type: 'SET_NEPSE_LAST_UPDATE'; payload: string };

const initialState: MarketState = {
  marketOverview: null,
  stocks: [],
  recommendations: [],
  anomalies: [],
  institutionalAlerts: [],
  livePrices: {},
  loading: true,
  error: null,
  nepseDataSource: 'unavailable',
  nepseProvider: undefined,
  nepseLastUpdate: undefined,
};

const MarketContext = createContext<MarketContextValue | undefined>(undefined);

function reducer(state: MarketState, action: Action): MarketState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_OVERVIEW':
      return { ...state, marketOverview: action.payload };
    case 'SET_STOCKS':
      return { ...state, stocks: action.payload };
    case 'SET_RECOMMENDATIONS':
      return { ...state, recommendations: action.payload };
    case 'ADD_ANOMALY':
      return { ...state, anomalies: [action.payload, ...state.anomalies] };
    case 'ADD_INSTITUTIONAL_ALERT':
      return { ...state, institutionalAlerts: [action.payload, ...state.institutionalAlerts] };
    case 'UPDATE_LIVE_PRICES':
      return { ...state, livePrices: { ...state.livePrices, ...action.payload } };
    case 'SET_NEPSE_DATA_SOURCE':
      return { ...state, nepseDataSource: action.payload };
    case 'SET_NEPSE_PROVIDER':
      return { ...state, nepseProvider: action.payload };
    case 'SET_NEPSE_LAST_UPDATE':
      return { ...state, nepseLastUpdate: action.payload };
    default:
      return state;
  }
}

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { socket, isConnected } = useSocket();

  const loadAll = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    const [overviewResult, stocksResult, recsResult] = await Promise.allSettled([
      stockAPI.getMarketOverview(),
      stockAPI.getAll(),
      recommendationAPI.getAll(),
    ]);

    if (overviewResult.status === 'fulfilled') {
      const overviewRes = overviewResult.value;
      dispatch({ type: 'SET_OVERVIEW', payload: overviewRes });
      dispatch({ type: 'SET_NEPSE_DATA_SOURCE', payload: coerceNepseDataSource(overviewRes?.source) });
      dispatch({ type: 'SET_NEPSE_PROVIDER', payload: overviewRes?.provider });
      dispatch({
        type: 'SET_NEPSE_LAST_UPDATE',
        payload: overviewRes?.kathmanduTime || overviewRes?.lastUpdated || overviewRes?.timestamp || new Date().toISOString(),
      });
    }

    if (stocksResult.status === 'fulfilled') {
      dispatch({ type: 'SET_STOCKS', payload: Array.isArray(stocksResult.value) ? stocksResult.value : [] });
    }

    if (recsResult.status === 'fulfilled') {
      dispatch({ type: 'SET_RECOMMENDATIONS', payload: Array.isArray(recsResult.value) ? recsResult.value : [] });
    } else {
      console.warn('Recommendations failed to load; market data can still render.', recsResult.reason);
      dispatch({ type: 'SET_RECOMMENDATIONS', payload: [] });
    }

    const criticalFailures = [overviewResult, stocksResult].filter((result) => result.status === 'rejected');
    if (criticalFailures.length === 2) {
      const message = getErrorMessage((criticalFailures[0] as PromiseRejectedResult).reason, 'Backend unavailable. Retrying when the server connects.');
      dispatch({ type: 'SET_ERROR', payload: message });
      toast.error(message, { id: 'market-load-error' });
    } else if (criticalFailures.length === 1) {
      const message = getErrorMessage((criticalFailures[0] as PromiseRejectedResult).reason, 'Some market data could not be loaded.');
      dispatch({ type: 'SET_ERROR', payload: message });
    } else {
      dispatch({ type: 'SET_ERROR', payload: null });
    }

    dispatch({ type: 'SET_LOADING', payload: false });
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!isConnected || state.loading || state.stocks.length) return;
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 400);
    return () => window.clearTimeout(timer);
  }, [isConnected, loadAll, state.loading, state.stocks.length]);

  useEffect(() => {
    if (!socket) return;

    const handlePriceUpdate = (
      updates: { symbol: string; price: number; change: number; changePercent: number; volume: number }[]
    ) => {
      if (!updates || !updates.length) return;
      const priceMap: Record<string, { price: number; change: number; changePercent: number }> = {};
      const updateBySymbol: Record<string, { price: number; change: number; changePercent: number }> = {};
      for (const u of updates) {
        priceMap[u.symbol] = {
          price: u.price,
          change: u.change,
          changePercent: u.changePercent,
        };
        updateBySymbol[u.symbol] = priceMap[u.symbol];
      }

      const currentStocks = Array.isArray(state.stocks) ? state.stocks : [];
      const nextStocks = currentStocks.map((s) => {
        const u = updateBySymbol[s.symbol];
        if (!u) return s;
        const latestPrice = s.latestPrice || {
          symbol: s.symbol,
          date: new Date().toISOString(),
          open: u.price,
          high: u.price,
          low: u.price,
          close: u.price,
          volume: 0,
          turnover: 0,
          priceChange: u.change,
          percentChange: u.changePercent,
        };
        return {
          ...s,
          currentPrice: u.price,
          priceChange: u.change,
          percentChange: u.changePercent,
          latestPrice: {
            ...latestPrice,
            close: u.price,
            priceChange: u.change,
            percentChange: u.changePercent,
            date: new Date().toISOString(),
          },
        };
      });

      dispatch({ type: 'SET_STOCKS', payload: nextStocks });
      dispatch({ type: 'UPDATE_LIVE_PRICES', payload: priceMap });
    };

    const handleNewRecommendation = (payload: any) => {
      const { toastMessage, ...rec } = payload || {};
      if (toastMessage) {
        toast.success(toastMessage);
      }
      dispatch({ type: 'SET_RECOMMENDATIONS', payload: [rec as Recommendation, ...state.recommendations] });
    };

    const handleInstitutionalAlert = (alert: { symbol: string; message: string; timestamp?: string | Date }) => {
      toast.success(alert.message || `Institutional activity detected on ${alert.symbol}`);
      const mapped: InstitutionalAlert = {
        symbol: alert.symbol,
        message: alert.message,
        date: alert.timestamp || new Date().toISOString(),
        totalAmount: 0,
        percent: 0,
      };
      dispatch({ type: 'ADD_INSTITUTIONAL_ALERT', payload: mapped });
    };

    const handleAnomalyAlert = (alert: {
      symbol: string;
      type: string;
      description: string;
      severity: 'low' | 'medium' | 'high';
    }) => {
      toast.error(alert.description || `Anomaly detected on ${alert.symbol}`);
      const mapped: AnomalyAlert = {
        symbol: alert.symbol,
        type: alert.type.toUpperCase() as AnomalyAlert['type'],
        severity: alert.severity.toUpperCase() as AnomalyAlert['severity'],
        description: alert.description,
      };
      dispatch({ type: 'ADD_ANOMALY', payload: mapped });
    };

    const handleNepseLiveUpdate = (payload: any) => {
      if (payload) {
        dispatch({ type: 'SET_NEPSE_DATA_SOURCE', payload: coerceNepseDataSource(payload.source) });
        dispatch({ type: 'SET_NEPSE_PROVIDER', payload: payload.provider });
        dispatch({
          type: 'SET_NEPSE_LAST_UPDATE',
          payload: payload.kathmanduTime || payload.lastUpdated || payload.timestamp || new Date().toISOString(),
        });

        const socketMarketOpen =
          typeof payload.apiStatus?.isMarketOpen === 'boolean'
            ? payload.apiStatus.isMarketOpen
            : typeof payload.isMarketOpen === 'boolean'
            ? payload.isMarketOpen
            : undefined;
        if (state.marketOverview) {
          dispatch({
            type: 'SET_OVERVIEW',
            payload: {
              ...state.marketOverview,
              source: coerceNepseDataSource(payload.source),
              provider: payload.provider || state.marketOverview.provider,
              isLive: Boolean(payload.isLive),
              isMarketOpen: socketMarketOpen ?? state.marketOverview.isMarketOpen,
              lastUpdated: payload.lastUpdated || state.marketOverview.lastUpdated,
              kathmanduTime: payload.kathmanduTime || state.marketOverview.kathmanduTime,
              message: payload.message || state.marketOverview.message,
            },
          });
        }

        const rows = Array.isArray(payload.data) ? payload.data : payload.data?.data;
        if (Array.isArray(rows) && rows.length) {
          const marketBySymbol: Record<string, any> = {};
          rows.forEach((row: any) => {
            const symbol = String(row.symbol || row.stockSymbol || row.securitySymbol || '').toUpperCase();
            if (!symbol) return;
            marketBySymbol[symbol] = row;
          });

          const existing = state.stocks.length ? state.stocks : rows.map(rowToStock).filter(Boolean) as Stock[];
          const nextStocks = existing.map((stock) => {
            const row = marketBySymbol[stock.symbol];
            if (!row) return stock;
            const price = Number(row.lastUpdatedPrice || row.lastTradedPrice || row.ltp || row.price || stock.currentPrice || 0);
            const percentChange = Number(row.changePercent || row.percentChange || row.perChange || stock.percentChange || 0);
            const priceChange = Number(row.change || row.priceChange || stock.priceChange || 0);
            const volume = Number(row.totalVolume || row.volume || stock.volume || 0);
            return {
              ...stock,
              currentPrice: price,
              priceChange,
              percentChange,
              volume,
              latestPrice: {
                ...(stock.latestPrice || {
                  symbol: stock.symbol,
                  date: payload.lastUpdated || payload.timestamp || new Date().toISOString(),
                  open: price,
                  high: price,
                  low: price,
                  close: price,
                  volume,
                  turnover: 0,
                  priceChange,
                  percentChange,
                }),
                close: price,
                volume,
                priceChange,
                percentChange,
                date: payload.lastUpdated || payload.timestamp || new Date().toISOString(),
              },
            };
          });

          dispatch({ type: 'SET_STOCKS', payload: nextStocks });
        }
      }
    };

    const handleNepseApiStatus = (payload: any) => {
      if (payload) {
        const source = coerceNepseDataSource(payload.source);
        dispatch({ type: 'SET_NEPSE_DATA_SOURCE', payload: source });
        dispatch({ type: 'SET_NEPSE_PROVIDER', payload: payload.provider });
        dispatch({
          type: 'SET_NEPSE_LAST_UPDATE',
          payload: payload.kathmanduTime || payload.lastUpdated || payload.timestamp || new Date().toISOString(),
        });

        if (state.marketOverview && typeof payload.isMarketOpen === 'boolean') {
          dispatch({
            type: 'SET_OVERVIEW',
            payload: {
              ...state.marketOverview,
              source,
              provider: payload.provider || state.marketOverview.provider,
              isLive: Boolean(payload.isLive),
              isMarketOpen: payload.isMarketOpen,
              lastUpdated: payload.lastUpdated || state.marketOverview.lastUpdated,
              kathmanduTime: payload.kathmanduTime || state.marketOverview.kathmanduTime,
              message: payload.message || state.marketOverview.message,
            },
          });
        }

        // Show toast alerts for API status changes
        if (!payload.isHealthy && payload.source === 'unavailable') {
          toast.error('NEPSE API unavailable - showing cached/fallback data', {
            duration: 4000,
            icon: '⚠️',
          });
        } else if (!payload.isHealthy && payload.source === 'fallback') {
          toast('Using fallback data - live NEPSE API unreachable', {
            duration: 4000,
            icon: '📊',
          });
        } else if (payload.isHealthy && source === 'live') {
          toast.success('Connected to live NEPSE market data', {
            duration: 2000,
            icon: '✓',
          });
        }
      }
    };

    socket.on('priceUpdate', handlePriceUpdate);
    socket.on('newRecommendation', handleNewRecommendation);
    socket.on('institutionalAlert', handleInstitutionalAlert);
    socket.on('anomalyAlert', handleAnomalyAlert);
    socket.on('nepse-live-update', handleNepseLiveUpdate);
    socket.on('nepse-api-status', handleNepseApiStatus);

    return () => {
      socket.off('priceUpdate', handlePriceUpdate);
      socket.off('newRecommendation', handleNewRecommendation);
      socket.off('institutionalAlert', handleInstitutionalAlert);
      socket.off('anomalyAlert', handleAnomalyAlert);
      socket.off('nepse-live-update', handleNepseLiveUpdate);
      socket.off('nepse-api-status', handleNepseApiStatus);
    };
  }, [socket, state.stocks, state.recommendations, state.marketOverview]);

  const value: MarketContextValue = {
    ...state,
    refreshData: loadAll,
  };

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
};

export const useMarket = () => {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarket must be used within MarketProvider');
  return ctx;
};
