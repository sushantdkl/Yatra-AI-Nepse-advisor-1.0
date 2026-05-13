import cron from 'node-cron';
import { Server } from 'socket.io';
import { StockPrice } from '../models/StockPrice';
import { Stock } from '../models/Stock';
import { detectPriceAnomaly, detectVolumeAnomaly } from '../services/anomalyDetector';
import { populateDatabase } from '../services/dataAggregator';
import { generateAllRecommendations } from '../services/recommendationEngine';
import {
	emitPriceUpdates,
	emitAnomalyAlert,
	emitMarketStatus,
	emitNewRecommendation,
	emitNepseLiveUpdate,
	isMarketOpen,
	emitTradingUpdates,
} from '../socket/marketSocket';

export const startScheduler = (io: Server): void => {
	const marketPollSeconds = Math.max(
		5,
		Math.min(59, parseInt(process.env.MARKET_POLL_INTERVAL_SECONDS || process.env.NEPSE_POLL_INTERVAL_SECONDS || '30', 10))
	);

	// Job 1: Market data polling, default every 30 seconds.
	cron.schedule(`*/${marketPollSeconds} * * * * *`, async () => {
		try {
			await emitNepseLiveUpdate(io);
			await emitTradingUpdates(io);
			if (!isMarketOpen()) return;
			await emitPriceUpdates(io);
		} catch (err) {
			console.error('Error in price update job', err);
		}
	});

	// Job 2: Every 5 minutes during market hours
	cron.schedule('*/5 11-15 * * 1-5', async () => {
		try {
			if (!isMarketOpen()) return;
			// Refresh mock market data
			await populateDatabase();

			// Run anomaly detection on latest prices
			const stocks = await Stock.find({ isActive: true }).lean();
			for (const s of stocks) {
				const prices = await StockPrice.find({ symbol: s.symbol })
					.sort({ date: 1 })
					.lean();
				if (!prices.length) continue;

				const priceAnomaly = detectPriceAnomaly(s.symbol, prices as any);
				const volumes = prices.map((p) => p.volume ?? 0);
				const volumeAnomaly = detectVolumeAnomaly(s.symbol, volumes);

				if (priceAnomaly.detected) {
					emitAnomalyAlert(io, {
						symbol: s.symbol,
						type: priceAnomaly.type,
						description: priceAnomaly.description,
						severity: priceAnomaly.severity,
					});
				}

				if (volumeAnomaly.detected) {
					emitAnomalyAlert(io, {
						symbol: s.symbol,
						type: volumeAnomaly.type,
						description: volumeAnomaly.description,
						severity: volumeAnomaly.severity,
					});
				}
			}
		} catch (err) {
			console.error('Error in anomaly detection job', err);
		}
	});

	// Job 3: Daily at 3:30 PM NPT (market close + 30 min)
	cron.schedule('15 10 * * 1-5', async () => {
		try {
			console.log('Running daily recommendation generation job...');
			await generateAllRecommendations();
			const recs = await (await import('../models/Recommendation')).Recommendation.find({
				isActive: true,
			})
				.sort({ confidenceScore: -1 })
				.lean();
			for (const rec of recs) {
				emitNewRecommendation(io, rec);
			}
		} catch (err) {
			console.error('Error in daily recommendation job', err);
		}
	});

	// Job 4: Daily at 10:45 AM NPT (15 min before open)
	cron.schedule('0 5 * * 1-5', async () => {
		try {
			console.log('Market opening in 15 minutes');
			await emitMarketStatus(io);
		} catch (err) {
			console.error('Error in market status job', err);
		}
	});
};
