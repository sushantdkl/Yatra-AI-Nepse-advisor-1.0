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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startScheduler = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const StockPrice_1 = require("../models/StockPrice");
const Stock_1 = require("../models/Stock");
const anomalyDetector_1 = require("../services/anomalyDetector");
const dataAggregator_1 = require("../services/dataAggregator");
const recommendationEngine_1 = require("../services/recommendationEngine");
const marketSocket_1 = require("../socket/marketSocket");
const startScheduler = (io) => {
    // Job 1: Every 30 seconds during market hours
    node_cron_1.default.schedule('*/30 * * * * *', async () => {
        try {
            if (!(0, marketSocket_1.isMarketOpen)())
                return;
            await (0, marketSocket_1.emitPriceUpdates)(io);
        }
        catch (err) {
            console.error('Error in price update job', err);
        }
    });
    // Job 2: Every 5 minutes during market hours
    node_cron_1.default.schedule('*/5 11-15 * * 1-5', async () => {
        try {
            if (!(0, marketSocket_1.isMarketOpen)())
                return;
            // Refresh mock market data
            await (0, dataAggregator_1.populateDatabase)();
            // Run anomaly detection on latest prices
            const stocks = await Stock_1.Stock.find({ isActive: true }).lean();
            for (const s of stocks) {
                const prices = await StockPrice_1.StockPrice.find({ symbol: s.symbol })
                    .sort({ date: 1 })
                    .lean();
                if (!prices.length)
                    continue;
                const priceAnomaly = (0, anomalyDetector_1.detectPriceAnomaly)(s.symbol, prices);
                const volumes = prices.map((p) => p.volume ?? 0);
                const volumeAnomaly = (0, anomalyDetector_1.detectVolumeAnomaly)(s.symbol, volumes);
                if (priceAnomaly.detected) {
                    (0, marketSocket_1.emitAnomalyAlert)(io, {
                        symbol: s.symbol,
                        type: priceAnomaly.type,
                        description: priceAnomaly.description,
                        severity: priceAnomaly.severity,
                    });
                }
                if (volumeAnomaly.detected) {
                    (0, marketSocket_1.emitAnomalyAlert)(io, {
                        symbol: s.symbol,
                        type: volumeAnomaly.type,
                        description: volumeAnomaly.description,
                        severity: volumeAnomaly.severity,
                    });
                }
            }
        }
        catch (err) {
            console.error('Error in anomaly detection job', err);
        }
    });
    // Job 3: Daily at 3:30 PM NPT (market close + 30 min)
    node_cron_1.default.schedule('15 10 * * 1-5', async () => {
        try {
            console.log('Running daily recommendation generation job...');
            await (0, recommendationEngine_1.generateAllRecommendations)();
            const recs = await (await Promise.resolve().then(() => __importStar(require('../models/Recommendation')))).Recommendation.find({
                isActive: true,
            })
                .sort({ confidenceScore: -1 })
                .lean();
            for (const rec of recs) {
                (0, marketSocket_1.emitNewRecommendation)(io, rec);
            }
        }
        catch (err) {
            console.error('Error in daily recommendation job', err);
        }
    });
    // Job 4: Daily at 10:45 AM NPT (15 min before open)
    node_cron_1.default.schedule('0 5 * * 1-5', async () => {
        try {
            console.log('Market opening in 15 minutes');
            await (0, marketSocket_1.emitMarketStatus)(io);
        }
        catch (err) {
            console.error('Error in market status job', err);
        }
    });
};
exports.startScheduler = startScheduler;
