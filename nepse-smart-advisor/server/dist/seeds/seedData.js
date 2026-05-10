"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("../config/db");
const dataAggregator_1 = require("../services/dataAggregator");
const recommendationEngine_1 = require("../services/recommendationEngine");
const User_1 = require("../models/User");
const Stock_1 = require("../models/Stock");
const Watchlist_1 = require("../models/Watchlist");
dotenv_1.default.config();
const seed = async () => {
    try {
        await (0, db_1.connectDB)();
        console.log('Connected to MongoDB for seeding');
        console.log('Fetching real-time data from live sources (no mock fallback)');
        await (0, dataAggregator_1.populateDatabase)();
        console.log('Real-time stock data populated');
        await (0, recommendationEngine_1.generateAllRecommendations)();
        console.log('Recommendations generated for all stocks');
        // Demo user and watchlist
        let demoUser = await User_1.User.findOne({ email: 'demo@nepse.com' });
        if (!demoUser) {
            const sampleStocks = await Stock_1.Stock.find().limit(5);
            const symbols = sampleStocks.map((s) => s.symbol);
            demoUser = await User_1.User.create({
                name: 'Demo User',
                email: 'demo@nepse.com',
                watchlist: symbols,
            });
            for (const sym of symbols) {
                await Watchlist_1.Watchlist.updateOne({ userId: demoUser._id, symbol: sym }, { $setOnInsert: { alertsEnabled: true } }, { upsert: true });
            }
            console.log('Demo user created with watchlist:', symbols.join(', '));
        }
        else {
            console.log('Demo user already exists, skipping creation');
        }
        console.log('Seed completed');
        process.exit(0);
    }
    catch (err) {
        console.error('Seeding failed', err);
        process.exit(1);
    }
};
seed();
