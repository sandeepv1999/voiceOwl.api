import { transcriptionService } from "../src/services/transcriptionService";
import { Transcription } from "../src/models/transcription";
import mongoose from "mongoose";

// Mock the Transcription model and external AI dependency
jest.mock("../src/models/transcription");
jest.mock("@google/generative-ai", () => {
  return {
    GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
      getGenerativeModel: jest.fn().mockReturnValue({
        generateContentStream: jest.fn().mockResolvedValue({
          // Async iterator that yields one chunk with text()
          stream: (async function* () {
            yield { text: () => "Generated transcription text" };
          })(),
        }),
      }),
    })),
  };
});

describe("TranscriptionService", () => {
  beforeAll(() => {
    process.env.GEMINI_API_KEY = "test-key";
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createTranscription", () => {
    it("should create a transcription successfully", async () => {
      const mockAudioUrl = "https://example.com/audio.mp3";
      const language = "es-ES";
      const mockTranscription = {
        _id: new mongoose.Types.ObjectId(),
        audioUrl: mockAudioUrl,
        transcription: "Generated transcription text",
        source: "default",
        createdAt: new Date(),
        save: jest.fn().mockResolvedValue(true),
      };

      (Transcription as unknown as jest.Mock).mockImplementation(() => {
        return mockTranscription as any;
      });

      const result = await transcriptionService.createTranscription(
        mockAudioUrl,
        language
      );

      expect(result).toBeDefined();
      expect(mockTranscription.save).toHaveBeenCalled();
    });

    it("should throw error on failure", async () => {
      const mockAudioUrl = "https://example.com/error.mp3";
      const language = "es-ES";

      (Transcription as unknown as jest.Mock).mockImplementation(() => {
        throw new Error("Database error");
      });

      await expect(
        transcriptionService.createTranscription(mockAudioUrl, language)
      ).rejects.toThrow("Failed to create transcription");
    });
  });

  describe("getRecentTranscriptions", () => {
    it("should fetch transcriptions from last 30 days", async () => {
      const mockItems = [
        {
          _id: new mongoose.Types.ObjectId(),
          audioUrl: "https://example.com/audio1.mp3",
          transcription: "Transcription 1",
          source: "default",
          createdAt: new Date(),
        },
        {
          _id: new mongoose.Types.ObjectId(),
          audioUrl: "https://example.com/audio2.mp3",
          transcription: "Transcription 2",
          source: "mock",
          createdAt: new Date(),
        },
      ];

      (Transcription.aggregate as unknown as jest.Mock).mockResolvedValue([
        {
          items: mockItems,
          count: [{ total: mockItems.length }],
        },
      ]);

      const result = await transcriptionService.getRecentTranscriptions();

      expect(result.count).toBe(2);
      expect(result.items).toHaveLength(2);
      expect(Transcription.aggregate).toHaveBeenCalled();
    });
  });
});
