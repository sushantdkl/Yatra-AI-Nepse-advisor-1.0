"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const mongoose_1 = require("mongoose");
const UserSchema = new mongoose_1.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    watchlist: { type: [String], default: [] },
    preferences: {
        riskTolerance: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
        preferredSectors: { type: [String], default: [] },
        emailAlerts: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.User = (0, mongoose_1.model)('User', UserSchema);
