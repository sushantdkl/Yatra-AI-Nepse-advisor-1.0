import { Schema, model, Document } from 'mongoose';

export type CompetitionStatus = 'draft' | 'active' | 'completed';

export interface CompetitionParticipant {
  userId: string;
  displayName: string;
  joinedAt: Date;
}

export interface ICompetition extends Document {
  name: string;
  description?: string;
  status: CompetitionStatus;
  startingBalance: number;
  startsAt: Date;
  endsAt?: Date;
  participants: CompetitionParticipant[];
  createdAt: Date;
  updatedAt: Date;
}

const CompetitionParticipantSchema = new Schema<CompetitionParticipant>(
  {
    userId: { type: String, required: true },
    displayName: { type: String, required: true },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CompetitionSchema = new Schema<ICompetition>(
  {
    name: { type: String, required: true },
    description: { type: String },
    status: { type: String, enum: ['draft', 'active', 'completed'], default: 'active' },
    startingBalance: { type: Number, default: 1_000_000 },
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date },
    participants: { type: [CompetitionParticipantSchema], default: [] },
  },
  { timestamps: true }
);

export const Competition = model<ICompetition>('Competition', CompetitionSchema);
