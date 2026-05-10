import { Schema, model, Document } from 'mongoose';

export type RiskTolerance = 'low' | 'medium' | 'high';

export interface UserPreferences {
  riskTolerance: RiskTolerance;
  preferredSectors: string[];
  emailAlerts: boolean;
}

export interface IUser extends Document {
  name: string;
  email: string;
  watchlist: string[];
  preferences: UserPreferences;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    watchlist: { type: [String], default: [] },
    preferences: {
      riskTolerance: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
      preferredSectors: { type: [String], default: [] },
      emailAlerts: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = model<IUser>('User', UserSchema);
