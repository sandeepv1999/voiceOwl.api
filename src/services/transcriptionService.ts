import { Transcription, type ITranscription } from "../models/transcription";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { CONSTANT } from "../constant/constant";
import { audioService } from "./audioService";
import { DateTime } from "luxon";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export class TranscriptionService {
  /**
   * Generate a mock transcription from audio
   * In production, this would use a real transcription service
   */
  private async generateTranscription(
    audioUrl: string,
    language: string
  ): Promise<string> {
    const audioBase64 = await audioService.downloadAudioAsBase64(audioUrl);
    const model = genAI.getGenerativeModel({
      model: CONSTANT.GEMINI_MODEL,
    });

    const result = await model.generateContentStream([
      {
        inlineData: {
          mimeType: "audio/mp3",
          data: audioBase64,
        },
      },
      {
        text: `Transcribe the audio accurately and then translate the transcription into ${language}. 
          Output only the final translated text with proper punctuation.`,
      },
    ]);

    let finalText = "";
    for await (const chunk of result.stream) {
      finalText += chunk.text();
    }
    // Return dummy transcription
    return finalText || `Transcribed text from ${audioUrl}`;
  }

  /**
   * Create a new transcription record
   */
  async createTranscription(
    audioUrl: string,
    language: string
  ): Promise<ITranscription> {
    try {
      // Generate transcription
      const transcription = await this.generateTranscription(
        audioUrl,
        language
      );

      // Save to MongoDB
      const transcriptionDoc = new Transcription({
        audioUrl,
        transcription,
      });

      const saved = await transcriptionDoc.save();
      return saved;
    } catch (error) {
      throw new Error(
        `Failed to create transcription: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get transcriptions from the last 30 days
   */
  async getRecentTranscriptions(): Promise<{
    count: number;
    items: ITranscription[];
  }> {
    try {
      const thirtyDaysAgo = DateTime.now().minus({ days: 30 }).toJSDate();

      const result = await Transcription.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $facet: {
            items: [{ $sort: { createdAt: -1 } }],
            count: [{ $count: "total" }],
          },
        },
      ]);

      return {
        count: result[0].count[0]?.total || 0,
        items: result[0].items,
      };
    } catch (error) {
      throw new Error(
        `Failed to fetch transcriptions: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}

export const transcriptionService = new TranscriptionService();
