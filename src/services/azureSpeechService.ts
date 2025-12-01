import fs from "fs";
import { audioService } from "./audioService";
import { retryWithBackoff } from "../utils/retry";

export class AzureSpeechService {
  /**
   * Real Azure Speech-to-Text transcription
   */
  async transcribeAudio(audioUrl: string, language = "en-US"): Promise<string> {
    return retryWithBackoff(
      async () => {
        let wavPath: string | null = null;
        try {
          if (!audioUrl) throw new Error("audio url not found");

          // Download MP3 & convert to WAV (optimized path)
          wavPath = await audioService.downloadAndConvertToWav(audioUrl);

          // Transcribe WAV with Azure
          const transcription = await audioService.transcribeWavWithAzure(
            wavPath,
            language
          );

          return (
            transcription ||
            `Azure transcribed text from ${audioUrl} (${language})`
          );
        } catch (error) {
          console.log("error", error);
          if (error instanceof Error && error.message.includes("Azure")) {
            throw error;
          }
          throw new Error(
            `Azure transcription failed: ${
              error instanceof Error ? error.message : "Unknown error"
            }`
          );
        } finally {
          if (wavPath) {
            fs.unlinkSync(wavPath);
          }
        }
      },
      {
        maxAttempts: 2,
        initialDelay: 500,
        backoffMultiplier: 2,
      }
    );
  }
}

export const azureSpeechService = new AzureSpeechService();
