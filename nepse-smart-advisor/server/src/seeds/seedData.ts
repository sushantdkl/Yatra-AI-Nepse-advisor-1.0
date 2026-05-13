import dotenv from 'dotenv';
import { connectDB } from '../config/db';
import { populateDatabase } from '../services/dataAggregator';
import { generateAllRecommendations } from '../services/recommendationEngine';
import { User } from '../models/User';
import { Stock } from '../models/Stock';
import { Watchlist } from '../models/Watchlist';

dotenv.config();

const seed = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding');

    console.log('Populating market data through provider chain');
    try {
      await populateDatabase();
      console.log('Stock data populated');
    } catch (error) {
      console.warn('Stock data population failed, but seed will continue:', error);
    }

    try {
      await generateAllRecommendations();
      console.log('Recommendations generated for all stocks');
    } catch (error) {
      console.warn('Recommendation generation failed, but seed will continue:', error);
    }

    // Demo user and watchlist
    let demoUser = await User.findOne({ email: 'demo@nepse.com' });
    if (!demoUser) {
      const sampleStocks = await Stock.find().limit(5);
      const symbols = sampleStocks.map((s) => s.symbol);

      demoUser = await User.create({
        name: 'Demo User',
        email: 'demo@nepse.com',
        watchlist: symbols,
      });

      for (const sym of symbols) {
        await Watchlist.updateOne(
          { userId: demoUser._id, symbol: sym },
          { $setOnInsert: { alertsEnabled: true } },
          { upsert: true }
        );
      }

      console.log('Demo user created with watchlist:', symbols.join(', '));
    } else {
      console.log('Demo user already exists, skipping creation');
    }

    console.log('Seed completed');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed', err);
    process.exit(1);
  }
};

seed();
