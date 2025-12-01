import request from "supertest";
import app from "../src/app";
import { azureSpeechService } from "../src/services/azureSpeechService";
import { Transcription } from "../src/models/transcription";
import mongoose from "mongoose";

jest.mock("../src/services/azureSpeechService");
jest.mock("../src/models/transcription");

describe("Azure Transcription Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/azure-transcription", () => {
    it("should create an Azure transcription successfully", async () => {
      const mockTranscriptionText =
        "Azure transcribed text from https://example.com/audio.mp3 (English)";
      const mockSaved = {
        _id: new mongoose.Types.ObjectId(),
        audioUrl: "https://example.com/audio.mp3",
        transcription: mockTranscriptionText,
        source: "azure",
        createdAt: new Date(),
      };

      (azureSpeechService.transcribeAudio as jest.Mock).mockResolvedValue(
        mockTranscriptionText
      );

      (Transcription.create as unknown as jest.Mock).mockResolvedValue(
        mockSaved
      );

      const response = await request(app)
        .post("/api/azure-transcription")
        .send({ audioUrl: "https://example.com/audio.mp3", language: "en-US" })
        .expect(201);

      expect(response.body.status).toBe("success");
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.transcription).toBe(mockTranscriptionText);
      expect(azureSpeechService.transcribeAudio).toHaveBeenCalledWith(
        "https://example.com/audio.mp3",
        "en-US"
      );
      expect(Transcription.create).toHaveBeenCalledWith({
        audioUrl: "https://example.com/audio.mp3",
        transcription: mockTranscriptionText,
        source: "azure",
      });
    });

    it("should handle Azure API errors via global error handler", async () => {
      (azureSpeechService.transcribeAudio as jest.Mock).mockRejectedValue(
        new Error("Azure Speech API error: Service unavailable")
      );

      const response = await request(app)
        .post("/api/azure-transcription")
        .send({ audioUrl: "https://example.com/azure-error.mp3" });

      // Global error handler defaults to 500 for unhandled errors
      expect(response.status).toBe(500);
      expect(response.body.status).toBe("error");
      expect(response.body.message).toBeDefined();
    });

    it("should support multiple languages", async () => {
      const mockTranscriptionText =
        "Texte transcrit par Azure depuis https://example.com/audio.mp3 (Français)";

      (azureSpeechService.transcribeAudio as jest.Mock).mockResolvedValue(
        mockTranscriptionText
      );

      const mockSaved = {
        _id: new mongoose.Types.ObjectId(),
        audioUrl: "https://example.com/audio.mp3",
        transcription: mockTranscriptionText,
        source: "azure",
        createdAt: new Date(),
      };

      (Transcription.create as unknown as jest.Mock).mockResolvedValue(
        mockSaved
      );

      const response = await request(app)
        .post("/api/azure-transcription")
        .send({ audioUrl: "https://example.com/audio.mp3", language: "fr-FR" })
        .expect(201);

      expect(azureSpeechService.transcribeAudio).toHaveBeenCalledWith(
        "https://example.com/audio.mp3",
        "fr-FR"
      );
      expect(Transcription.create).toHaveBeenCalled();
      expect(response.body.data.transcription).toBe(mockTranscriptionText);
    });
  });
});
