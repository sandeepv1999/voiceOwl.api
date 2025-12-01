import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITranscription extends Document {
  audioUrl: string;
  transcription: string;
  source?: string;
  createdAt: Date;
}

type ISource = "default" | "azure";

const TRANSCRIPTION_SOURCE: { [key in ISource]: ISource } = {
  default: "default",
  azure: "azure",
};

const TranscriptionSchema: Schema = new Schema(
  {
    audioUrl: {
      type: String,
      required: true,
      index: true,
    },
    transcription: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      enum: [...Object.values(TRANSCRIPTION_SOURCE)],
      default: TRANSCRIPTION_SOURCE.default,
    },
  },
  {
    timestamps: true,
  }
);

// This index supports queries filtering by createdAt
TranscriptionSchema.index({ createdAt: -1 });

export const Transcription: Model<ITranscription> =
  mongoose.model<ITranscription>("transcription", TranscriptionSchema);
