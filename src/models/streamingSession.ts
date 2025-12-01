import mongoose, { Schema, Document } from "mongoose";

export interface IStreamingSession extends Document {
  sessionId: string;
  startedAt: Date;
  endedAt?: Date;
  chunkCount: number;
  totalDuration: number;
}

const StreamingSessionSchema = new Schema<IStreamingSession>({
  sessionId: { type: String, required: true, unique: true },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date },
  chunkCount: { type: Number, default: 0 },
  totalDuration: { type: Number, default: 0 },
});

export const StreamingSession = mongoose.model<IStreamingSession>(
  "StreamingSession",
  StreamingSessionSchema
);
