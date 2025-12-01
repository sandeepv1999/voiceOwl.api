import request from "supertest";
import app from "../src/app";
import { transcriptionService } from "../src/services/transcriptionService";
import mongoose from "mongoose";

jest.mock("../src/services/transcriptionService");

describe("Transcription Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/transcription", () => {
    it("should create a transcription successfully", async () => {
      const mockTranscription = {
        _id: new mongoose.Types.ObjectId(),
        audioUrl: "https://example.com/audio.mp3",
        transcription: "Transcribed text",
        source: "default",
        createdAt: new Date(),
      };

      (transcriptionService.createTranscription as jest.Mock).mockResolvedValue(
        mockTranscription
      );

      const response = await request(app)
        .post("/api/transcription")
        .send({ audioUrl: "https://example.com/audio.mp3" })
        .expect(201);

      expect(response.body.status).toBe("success");
      expect(response.body.data.id).toBeDefined();
      // controller passes default language "en-US" as second argument
      expect(transcriptionService.createTranscription).toHaveBeenCalledWith(
        "https://example.com/audio.mp3",
        "en-US"
      );
    });

    it("should return 400 if audioUrl is missing", async () => {
      const response = await request(app)
        .post("/api/transcription")
        .send({})
        .expect(400);

      expect(response.body.status).toBe("fail");
    });

    it("should return 400 if audioUrl is invalid", async () => {
      const response = await request(app)
        .post("/api/transcription")
        .send({ audioUrl: "invalid-url" })
        .expect(400);

      expect(response.body.status).toBe("fail");
    });
  });

  describe("GET /api/transcriptions", () => {
    it("should fetch recent transcriptions", async () => {
      const mockItems = [
        {
          _id: new mongoose.Types.ObjectId(),
          audioUrl: "https://example.com/audio1.mp3",
          transcription: "Transcription 1",
          source: "default",
          createdAt: new Date(),
        },
      ];

      (
        transcriptionService.getRecentTranscriptions as jest.Mock
      ).mockResolvedValue({
        count: mockItems.length,
        items: mockItems,
      });

      const response = await request(app)
        .get("/api/transcriptions")
        .expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.count).toBe(1);
      expect(response.body.items).toHaveLength(1);
    });
  });
});
