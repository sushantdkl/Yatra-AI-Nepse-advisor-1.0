"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nepse-advisor';
const connectDB = async () => {
    const connectWithRetry = async () => {
        try {
            await mongoose_1.default.connect(MONGODB_URI);
            console.log('MongoDB connected');
        }
        catch (err) {
            console.error('MongoDB connection error, retrying in 5s', err);
            setTimeout(connectWithRetry, 5000);
        }
    };
    mongoose_1.default.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected, retrying...');
        connectWithRetry();
    });
    await connectWithRetry();
};
exports.connectDB = connectDB;
