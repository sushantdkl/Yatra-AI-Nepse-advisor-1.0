import { Server } from 'socket.io';
import { Stock } from '../models/Stock';
import { StockPrice } from '../models/StockPrice';
import { Recommendation } from '../models/Recommendation';
import { getNepseLiveMarket, getApiStatus } from '../services/nepseService';







 export const isMarketOpen = (): boolean => {
   const now = new Date();
   // Convert current time to Nepal Time (UTC+5:45)
   const utcMillis = now.getTime() + now.getTimezoneOffset() * 60_000;
   const nptOffsetMinutes = 5 * 60 + 45;
   const nptDate = new Date(utcMillis + nptOffsetMinutes * 60_000);
 
   const day = nptDate.getUTCDay(); // 0 = Sunday, 6 = Saturday
   if (day === 0 || day === 6) return false;
 
   const hours = nptDate.getUTCHours();
   const minutes = nptDate.getUTCMinutes();
   const minutesSinceMidnight = hours * 60 + minutes;
 
   // Market hours: 11:00 - 15:00 NPT
   const openMinutes = 11 * 60;
   const closeMinutes = 15 * 60;
   return minutesSinceMidnight >= openMinutes && minutesSinceMidnight < closeMinutes;
 };
 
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
 
   // Simple synthetic index using average percent change of latest prices
   const latestPrices = await StockPrice.aggregate([
     { $sort: { date: -1 } },
     { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
   ]);
 
   let indexValue = 2000;
   if (latestPrices.length) {
     const avgChange =
       latestPrices.reduce((sum, p) => sum + (p.doc.percentChange ?? 0), 0) /
       latestPrices.length;
     indexValue = Number((2000 * (1 + avgChange / 100)).toFixed(2));
   }
 
   // Compute next market open time in NPT
   const now = new Date();
   const utcMillis = now.getTime() + now.getTimezoneOffset() * 60_000;
   const nptOffsetMinutes = 5 * 60 + 45;
   const nptNow = new Date(utcMillis + nptOffsetMinutes * 60_000);
 
   let day = nptNow.getUTCDay();
   let year = nptNow.getUTCFullYear();
   let month = nptNow.getUTCMonth();
   let date = nptNow.getUTCDate();
 
   const advanceToNextWeekday = () => {
     do {
       const d = new Date(Date.UTC(year, month, date + 1));
       year = d.getUTCFullYear();
       month = d.getUTCMonth();
       date = d.getUTCDate();
       day = d.getUTCDay();
     } while (day === 0 || day === 6);
   };
 
   // If after close time, move to next weekday
   const hours = nptNow.getUTCHours();
   const minutes = nptNow.getUTCMinutes();
   const minutesSinceMidnight = hours * 60 + minutes;
   const closeMinutes = 15 * 60;
   if (minutesSinceMidnight >= closeMinutes || day === 0 || day === 6) {
     advanceToNextWeekday();
   }
 
   const nextOpen = new Date(Date.UTC(year, month, date, 11 - 5, 0)); // 11:00 NPT
   const nextOpenTime = new Date(
     nextOpen.getTime() - nptOffsetMinutes * 60_000
   ).toISOString();
 
   io.emit('marketStatus', {
     isOpen: open,
     nextOpenTime,
     indexValue,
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
     const apiStatus = getApiStatus();

     io.emit('nepse-live-update', {
       data: result.data || [],
       source: result.source,
       timestamp: new Date().toISOString(),
       apiStatus,
     });

     // Emit API status
     io.emit('nepse-api-status', {
       isHealthy: apiStatus.isHealthy,
       source: result.source,
       timestamp: new Date().toISOString(),
     });
   } catch (error) {
     console.error('Error emitting NEPSE live update:', error);
     io.emit('nepse-api-status', {
       isHealthy: false,
       source: 'unavailable',
       timestamp: new Date().toISOString(),
     });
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

     // Start NEPSE polling if this is the first client
     if (connectedClients === 1 && !nepseUpdateInterval) {
       const pollInterval = parseInt(process.env.NEPSE_POLL_INTERVAL_SECONDS || '30', 10) * 1000;
       nepseUpdateInterval = setInterval(() => {
         void emitNepseLiveUpdate(io);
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
