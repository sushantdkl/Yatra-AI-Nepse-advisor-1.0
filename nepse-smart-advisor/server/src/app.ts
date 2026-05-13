import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import { Server } from 'socket.io';
import { connectDB } from './config/db';
import stockRouter from './routes/stocks';
import recommendationRouter from './routes/recommendations';
import sectorRouter from './routes/sectors';
import watchlistRouter from './routes/watchlist';
import nepseRouter from './routes/nepse';
import marketRouter from './routes/market';
import tradeRouter from './routes/trades';
import portfolioRouter from './routes/portfolio';
import competitionRouter from './routes/competitions';
import leaderboardRouter from './routes/leaderboard';
import newsRouter from './routes/news';
import { errorHandler } from './middleware/errorHandler';
import { initializeSocket } from './socket/marketSocket';
import { startScheduler } from './scheduler/marketScheduler';

dotenv.config();

const app = express();
const server = http.createServer(app);

const rawClientUrl =
	process.env.CLIENT_URL ||
	'http://localhost:5173,http://localhost:5176,http://localhost:5178,http://localhost:5179,http://localhost:5180,http://localhost:5181';
const CLIENT_URLS = rawClientUrl.split(',').map((u) => u.trim());
const isDev = process.env.NODE_ENV !== 'production';

const io = new Server(server, {
	cors: {
		// In development, allow any origin (e.g. any Vite dev port)
		origin: isDev ? true : CLIENT_URLS,
		methods: ['GET', 'POST', 'PUT', 'DELETE'],
	},
});

app.use(
	cors({
		// In development, reflect the request origin to avoid CORS issues
		origin: isDev ? true : CLIENT_URLS,
	})
);
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

app.use('/api/stocks', stockRouter);
app.use('/api/recommendations', recommendationRouter);
app.use('/api/sectors', sectorRouter);
app.use('/api/watchlist', watchlistRouter);
app.use('/api/nepse', nepseRouter);
app.use('/api/market', marketRouter);
app.use('/api/trades', tradeRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/competitions', competitionRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/news', newsRouter);

app.get('/api/health', (_req, res) => {
	res.json({
		status: 'ok',
		time: new Date().toISOString(),
	});
});

// Global error handler should be registered after all routes
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5001;

const start = async () => {
	console.log('\n========== NEPSE Smart Advisor - Server Startup ==========');
	console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
	console.log(`Node Version: ${process.version}`);
	
	// MongoDB Connection
	console.log('\n📦 Connecting to MongoDB...');
	console.log(`   URI: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/nepse-advisor'}`);
	await connectDB();
	console.log('   ✅ MongoDB connected successfully');

	// NEPSE Configuration
	console.log('\n🌍 Market Data Configuration:');
	console.log(`   Provider: ${process.env.MARKET_DATA_PROVIDER || 'merolagani'}`);
	console.log(`   MeroLagani live page: ${process.env.MEROLAGANI_LIVE_URL || 'https://merolagani.com/latestmarket.aspx'}`);
	console.log(`   Nepsetty on-demand stock lookup: ${process.env.NEPSETTY_API_BASE_URL || 'https://nepsetty.kokomo.workers.dev'}`);
	console.log(`   YONEPSE JSON fallback: ${process.env.YONEPSE_BASE_URL || 'https://shubhamnpk.github.io/yonepse/data'}`);
	console.log(`   Enrichment scrapers: ${(process.env.ENABLE_SCRAPER_PROVIDERS || 'true') !== 'false' ? 'ENABLED' : 'DISABLED'}`);
	console.log(`   Cache TTL: ${process.env.MARKET_CACHE_TTL_SECONDS || process.env.NEPSE_CACHE_TTL_SECONDS || '30'}s`);
	console.log(`   Polling Interval: ${process.env.MARKET_POLL_INTERVAL_SECONDS || process.env.NEPSE_POLL_INTERVAL_SECONDS || '30'}s`);
	console.log(`   Timezone: ${process.env.MARKET_TIMEZONE || 'Asia/Kathmandu'}`);
	console.log(`   Fallbacks: ${(process.env.ENABLE_MARKET_FALLBACK || 'true') !== 'false' ? 'ENABLED' : 'DISABLED'}`);

	// CORS Configuration
	console.log('\n🔐 CORS Configuration:');
	const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
	clientUrls.forEach((url) => console.log(`   ✓ ${url.trim()}`));

	// Start Server
	server.listen(PORT, () => {
		console.log(`\n✅ Server running on http://localhost:${PORT}`);
		console.log(`   API: http://localhost:${PORT}/api`);
		console.log(`   WebSocket: ws://localhost:${PORT}`);
		console.log('\n📊 Initializing real-time features...');
		initializeSocket(io);
		startScheduler(io);
		console.log('   ✅ Socket.IO initialized');
		console.log('   ✅ Market scheduler started');
		console.log('\n🚀 Yatra Smart Advisor ready for connections!');
		console.log('========================================================\n');
	});
};

start().catch((err) => {
	console.error('❌ Failed to start server:', err.message);
	console.error(err.stack);
	process.exit(1);
});

