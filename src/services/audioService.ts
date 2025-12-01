import axios, { AxiosError } from "axios";
import { retryWithBackoff } from "../utils/retry";
import fs from "fs";
import path from "path";
import Ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { v4 as uuidv4 } from "uuid";
/**
 * Download audio from URL and return as Base64 string
 */
export class AudioService {
  /**
   * Download audio and convert to base64 with retry
   */
  async downloadAudioAsBase64(audioUrl: string): Promise<string> {
    return retryWithBackoff(
      async () => {
        // Simulate mock error for testing
        if (audioUrl.includes("error")) {
          throw new Error("Failed to download audio file (simulated)");
        }

        try {
          const response = await axios.get(audioUrl, {
            responseType: "arraybuffer",
            headers: {
              "User-Agent": "Mozilla/5.0 Chrome/120 Safari/537.36",
            },
          });
          return Buffer.from(response.data).toString("base64");
        } catch (error) {
          if (axios.isAxiosError(error)) {
            const message = (error as AxiosError).message || "Network error";
            throw new Error(`Audio download failed: ${message}`);
          }
          throw error;
        }
      },
      {
        maxAttempts: 2,
        initialDelay: 1000,
        backoffMultiplier: 2,
      }
    );
  }

  async downloadAndConvertToWav(audioUrl: string): Promise<string> {
    const tempId = uuidv4();
    const tempDir = path.join(process.cwd(), "tmp");
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    const tempMp3 = path.join(tempDir, `${tempId}.mp3`);
    const tempWav = path.join(tempDir, `${tempId}.wav`);

    // 1️⃣ Reuse download logic to get Base64 first
    const base64Audio = await this.downloadAudioAsBase64(audioUrl);

    // Convert Base64 back to Buffer
    const audioBuffer = Buffer.from(base64Audio, "base64");

    // Write MP3 to temp file
    fs.writeFileSync(tempMp3, audioBuffer);
    Ffmpeg.setFfmpegPath(ffmpegPath as string);

    // 2. Convert MP3 → WAV (16-bit PCM, 16kHz, mono)
    await new Promise<any>((resolve, reject) => {
      Ffmpeg(tempMp3)
        .toFormat("wav")
        .outputOptions(["-acodec pcm_s16le", "-ac 1", "-ar 16000"])
        .save(tempWav)
        .on("end", resolve)
        .on("error", reject);
    });
    // Delete MP3
    if (fs.existsSync(tempMp3)) fs.unlinkSync(tempMp3);
    return tempWav;
  }

  /**
   * Transcribe WAV file using Azure Speech-to-Text
   * Simple transcription - no translation, no auto-detect
   *
   * @param wavPath - Path to the WAV file
   * @param language - Recognition language (e.g., "en-US", "hi-IN")
   * @returns Promise<string> - Transcribed text
   */

  async transcribeWavWithAzure(
    wavPath: string,
    lang = "en-US"
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        if (!fs.existsSync(wavPath)) {
          return reject(new Error("WAV file does not exist"));
        }

        const speechConfig = sdk.SpeechConfig.fromSubscription(
          process.env.AZURE_SPEECH_KEY!,
          process.env.AZURE_REGION!
        );

        speechConfig.speechRecognitionLanguage = lang;
        // 4. Read audio correctly
        const audioBuffer = fs.readFileSync(wavPath);
        const audioConfig = sdk.AudioConfig.fromWavFileInput(audioBuffer);

        // 5. Create recognizer
        const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

        // 6. Fast single-shot recognition
        recognizer.recognizeOnceAsync(
          (result) => {
            recognizer.close();

            if (result.reason === sdk.ResultReason.RecognizedSpeech) {
              return resolve(result.text);
            }

            if (result.reason === sdk.ResultReason.NoMatch) {
              return reject(new Error("No speech recognized"));
            }

            if (result.reason === sdk.ResultReason.Canceled) {
              const details = sdk.CancellationDetails.fromResult(result);
              return reject(new Error(details.errorDetails));
            }
          },
          (err) => {
            recognizer.close();
            reject(err);
          }
        );
      } catch (err) {
        reject(err);
      }
    });
  }

  validateAudioUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return ["http:", "https:"].includes(urlObj.protocol);
    } catch {
      return false;
    }
  }
}

export const audioService = new AudioService();
