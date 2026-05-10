import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { MarketOverview, Recommendation, Stock, AnomalyAlert, InstitutionalAlert } from '../types';
import { stockAPI, recommendationAPI } from '../services/api';
import useSocket from '../hooks/useSocket';
import toast from 'react-hot-toast';

interface MarketState {
  marketOverview: MarketOverview | null;
  stocks: Stock[];
  recommendations: Recommendation[];
  anomalies: AnomalyAlert[];
  institutionalAlerts: InstitutionalAlert[];
  livePrices: Record<string, { price: number; change: number; changePercent: number }>;
  loading: boolean;
  error?: string | null;
  nepseDataSource?: 'live' | 'cached' | 'fallback' | 'unavailable';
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
  | { type: 'SET_NEPSE_DATA_SOURCE'; payload: 'live' | 'cached' | 'fallback' | 'unavailable' }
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
    case 'SET_NEPSE_LAST_UPDATE':
      return { ...state, nepseLastUpdate: action.payload };
    default:
      return state;
  }
}

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { socket } = useSocket();

  const loadAll = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    try {
      const [overviewRes, stocksRes, recsRes] = await Promise.all([
        stockAPI.getMarketOverview(),
        stockAPI.getAll(),
        recommendationAPI.getAll(),
      ]);
      dispatch({ type: 'SET_OVERVIEW', payload: overviewRes });
      dispatch({ type: 'SET_STOCKS', payload: stocksRes });
      dispatch({ type: 'SET_RECOMMENDATIONS', payload: recsRes });
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to load market data';
      dispatch({ type: 'SET_ERROR', payload: message });
      toast.error(message);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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
        dispatch({ type: 'SET_NEPSE_DATA_SOURCE', payload: payload.source || 'live' });
        dispatch({ type: 'SET_NEPSE_LAST_UPDATE', payload: payload.timestamp });
      }
    };

    const handleNepseApiStatus = (payload: any) => {
      if (payload) {
        const source = payload.isHealthy ? 'live' : payload.source;
        dispatch({ type: 'SET_NEPSE_DATA_SOURCE', payload: source });

        // Show toast alerts for API status changes
        if (!payload.isHealthy && payload.source === 'unavailable') {
          toast.error('NEPSE API unavailable - showing cached/fallback data', {
            duration: 4000,
            icon: '⚠️',
          });
        } else if (!payload.isHealthy && payload.source === 'fallback') {
          toast.warning('Using fallback data - live NEPSE API unreachable', {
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
  }, [socket, state.stocks, state.recommendations]);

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
