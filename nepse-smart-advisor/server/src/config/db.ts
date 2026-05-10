import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nepse-advisor';
let retryCount = 0;
const MAX_RETRIES = 10;

export const connectDB = async () => {
  const connectWithRetry = async () => {
    try {
      await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      console.log('   ✅ MongoDB connection established');
      retryCount = 0;
    } catch (err: any) {
      retryCount++;
      if (retryCount <= MAX_RETRIES) {
        console.error(
          `   ⚠️  MongoDB connection failed (attempt ${retryCount}/${MAX_RETRIES}): ${err.message}`
        );
        console.log('   ⏳ Retrying in 3 seconds...');
        await new Promise((resolve) => setTimeout(resolve, 3000));
        await connectWithRetry();
      } else {
        console.error('   ❌ MongoDB connection failed after maximum retries');
        throw new Error(
          `Failed to connect to MongoDB at ${MONGODB_URI}. Please ensure MongoDB is running.`
        );
      }
    }
  };

  mongoose.connection.on('disconnected', () => {
    console.warn('   ⚠️  MongoDB disconnected unexpectedly, attempting to reconnect...');
    connectWithRetry().catch((err) => {
      console.error('   ❌ Reconnection failed:', err.message);
    });
  });

  mongoose.connection.on('error', (err) => {
    console.error('   ❌ MongoDB error:', err.message);
  });

  await connectWithRetry();
};
