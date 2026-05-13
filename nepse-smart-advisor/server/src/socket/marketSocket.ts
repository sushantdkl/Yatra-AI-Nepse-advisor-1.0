import { Server } from 'socket.io';
import { Stock } from '../models/Stock';
import { StockPrice } from '../models/StockPrice';
import { Recommendation } from '../models/Recommendation';
import { getNepseLiveMarket, getApiStatus, getKathmanduTimestamp, getNepseIndex, getNepseSummary } from '../services/nepseService';
import { getPortfolioSummary } from '../services/portfolioService';
import { getLeaderboard } from '../services/leaderboardService';
import { getNepalOffsetDate, isMarketOpenNow, NEPAL_TIME_OFFSET_MINUTES } from '../services/marketData/providerUtils';







 export const isMarketOpen = (): boolean => isMarketOpenNow();
 
 export const emitPriceUpdates = async (io: Server): Promise<void> => {
   // Get all active stocks and their latest price
   const stocks = await Stock.find({ isActive: true }).lean();
   if (!stocks.length) return;
 
   const latestPrices = await StockPrice.aggregate([
     { $sort: { date: -1 } },
     { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
   ]);
 
   const open = isMarketOpen();
   const payload = latestPrices.map((p) => {
     const basePrice = p.doc.close ?? 0;
     let simulatedPrice = basePrice;
     if (open && basePrice > 0) {
       const deltaPct = (Math.random() * 2 - 1) / 100; // -1% to +1%
       simulatedPrice = Number((basePrice * (1 + deltaPct)).toFixed(2));
     }
     const change = simulatedPrice - basePrice;
     const changePercent = basePrice > 0 ? (change / basePrice) * 100 : 0;
 
     return {
       symbol: p.doc.symbol,
       price: simulatedPrice,
       change: Number(change.toFixed(2)),
       changePercent: Number(changePercent.toFixed(2)),
       volume: p.doc.volume ?? 0,
     };
   });
 
   io.emit('priceUpdate', payload);
 };
 
 export const emitNewRecommendation = (
   io: Server,
   recommendation: any
 ): void => {
   const recObj = recommendation?.toObject ? recommendation.toObject() : recommendation;
   const symbol = recObj?.symbol ?? 'NABIL';
   const signal = recObj?.signal ?? 'BUY';
   const confidenceScore = Number((recObj?.confidenceScore ?? 0).toFixed?.(2) ?? recObj?.confidenceScore ?? 0);
   const confidencePct = Math.round(confidenceScore);
 
   const toastMessage = `New ${signal} signal for ${symbol} - ${confidencePct}% confidence`;
 
   io.emit('newRecommendation', {
     ...recObj,
     toastMessage,
   });
 };
 
 export const emitInstitutionalAlert = (
   io: Server,
   data: { symbol: string; message: string; timestamp?: string | Date }
 ): void => {
   io.emit('institutionalAlert', {
     symbol: data.symbol,
     message: data.message,
     timestamp: data.timestamp ?? new Date().toISOString(),
   });
 };
 
 export const emitMarketStatus = async (io: Server): Promise<void> => {
   const open = isMarketOpen();
 
   const [indexResult, summaryResult] = await Promise.allSettled([getNepseIndex(), getNepseSummary()]);
   const indexResponse = indexResult.status === 'fulfilled' ? indexResult.value : null;
   const summaryResponse = summaryResult.status === 'fulfilled' ? summaryResult.value : null;
   const firstIndex = Array.isArray(indexResponse?.data) ? (indexResponse.data as any[])[0] : null;
   const summary = (summaryResponse?.data || {}) as any;
   const indexValue = Number(firstIndex?.value ?? summary?.nepseIndex ?? 0);
   const nextOpenTime = getNextMarketOpenTime();
 
   io.emit('marketStatus', {
     isOpen: open,
     nextOpenTime,
     indexValue,
     indexChange: Number(firstIndex?.change ?? summary?.indexChange ?? 0),
     indexChangePercent: Number(firstIndex?.changePercent ?? summary?.indexChangePercent ?? 0),
     source: indexResponse?.source || summaryResponse?.source || 'unavailable',
     provider: indexResponse?.provider || summaryResponse?.provider,
   });
 };
 
 export const emitAnomalyAlert = (
   io: Server,
   data: { symbol: string; type: string; description: string; severity: 'low' | 'medium' | 'high' }
 ): void => {
   io.emit('anomalyAlert', {
     symbol: data.symbol,
     type: data.type,
     description: data.description,
     severity: data.severity,
   });
 };

 // Emit real-time NEPSE market data
 export const emitNepseLiveUpdate = async (io: Server): Promise<void> => {
   try {
     const result = await getNepseLiveMarket();
     const apiStatusResponse = getApiStatus();
     const apiStatus = (apiStatusResponse.data || {}) as any;

     io.emit('nepse-live-update', {
       data: result.data || [],
       source: result.source,
       provider: result.provider,
       isLive: Boolean(result.isLive),
       timestamp: new Date().toISOString(),
       lastUpdated: result.lastUpdated,
       kathmanduTime: result.kathmanduTime || getKathmanduTimestamp(),
       message: result.message,
       apiStatus,
     });

     // Emit API status
     io.emit('nepse-api-status', {
       isHealthy: Boolean(apiStatus.isHealthy),
       source: result.source,
       provider: result.provider,
       isLive: Boolean(result.isLive),
       isMarketOpen: isMarketOpen(),
       timestamp: new Date().toISOString(),
       lastUpdated: result.lastUpdated,
       kathmanduTime: getKathmanduTimestamp(),
       message: result.message,
     });
   } catch (error) {
     console.error('Error emitting NEPSE live update:', error);
     io.emit('nepse-api-status', {
       isHealthy: false,
       source: 'unavailable',
       isMarketOpen: isMarketOpen(),
       timestamp: new Date().toISOString(),
       kathmanduTime: getKathmanduTimestamp(),
     });
   }
 };

 export const emitTradingUpdates = async (io: Server): Promise<void> => {
   try {
     const [portfolio, leaderboard] = await Promise.all([
       getPortfolioSummary(),
       getLeaderboard(undefined, 10),
     ]);

     io.emit('portfolio-update', {
       data: portfolio,
       timestamp: new Date().toISOString(),
       kathmanduTime: getKathmanduTimestamp(),
     });

     io.emit('leaderboard-update', {
       data: leaderboard,
       timestamp: new Date().toISOString(),
       kathmanduTime: getKathmanduTimestamp(),
     });
   } catch (error) {
     console.error('Error emitting trading updates:', error);
   }
 };
 
 export const initializeSocket = (io: Server): void => {
   let connectedClients = 0;
   let nepseUpdateInterval: NodeJS.Timeout | null = null;

   io.on('connection', (socket) => {
     connectedClients += 1;
     console.log('Client connected', socket.id, 'total:', connectedClients);

     // Send initial market data immediately
     void emitMarketStatus(io);
     void emitPriceUpdates(io);
     void emitNepseLiveUpdate(io);
     void emitTradingUpdates(io);

     // Start NEPSE polling if this is the first client
     if (connectedClients === 1 && !nepseUpdateInterval) {
       const pollInterval =
         parseInt(process.env.MARKET_POLL_INTERVAL_SECONDS || process.env.NEPSE_POLL_INTERVAL_SECONDS || '30', 10) *
         1000;
       nepseUpdateInterval = setInterval(() => {
         void emitNepseLiveUpdate(io);
         void emitTradingUpdates(io);
       }, pollInterval);
       console.log(`Started NEPSE polling every ${pollInterval}ms`);
     }

     socket.on('disconnect', () => {
       connectedClients = Math.max(0, connectedClients - 1);
       console.log('Client disconnected', socket.id, 'total:', connectedClients);

       // Stop polling when all clients disconnect
       if (connectedClients === 0 && nepseUpdateInterval) {
         clearInterval(nepseUpdateInterval);
         nepseUpdateInterval = null;
         console.log('Stopped NEPSE polling (no clients)');
       }
     });
   });
 };

 const getNextMarketOpenTime = (date = new Date()): string => {
   const nptNow = getNepalOffsetDate(date);
   let day = nptNow.getUTCDay();
   let year = nptNow.getUTCFullYear();
   let month = nptNow.getUTCMonth();
   let dayOfMonth = nptNow.getUTCDate();
   const minutesSinceMidnight = nptNow.getUTCHours() * 60 + nptNow.getUTCMinutes();
   const openMinutes = 11 * 60;
   const closeMinutes = 15 * 60;
   const isWeekday = day >= 1 && day <= 5;

   const advanceToNextWeekday = () => {
     do {
       const next = new Date(Date.UTC(year, month, dayOfMonth + 1));
       year = next.getUTCFullYear();
       month = next.getUTCMonth();
       dayOfMonth = next.getUTCDate();
       day = next.getUTCDay();
     } while (day === 0 || day === 6);
   };

   if (!isWeekday || minutesSinceMidnight >= closeMinutes) {
     advanceToNextWeekday();
   } else if (minutesSinceMidnight >= openMinutes) {
     advanceToNextWeekday();
   }

   const openInKathmanduWallTime = Date.UTC(year, month, dayOfMonth, 11, 0, 0);
   return new Date(openInKathmanduWallTime - NEPAL_TIME_OFFSET_MINUTES * 60_000).toISOString();
 };
