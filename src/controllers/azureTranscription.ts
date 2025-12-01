import { Request, Response } from "express";
import { azureSpeechService } from "../services/azureSpeechService";
import { Transcription } from "../models/transcription";
import { asyncHandler } from "../middleware/errorHandler";
import { ITranscriptionRequest } from "../types/transcription";

export const createAzureTranscription = asyncHandler(
  async (req: Request<{}, {}, ITranscriptionRequest>, res: Response) => {
    const { audioUrl, language = "en-US" } = req.body;

    // Transcribe using Azure (mocked or real)
    const transcriptionText = await azureSpeechService.transcribeAudio(
      audioUrl,
      language
    );

    // Save transcription in MongoDB
    const saved = await Transcription.create({
      audioUrl,
      transcription: transcriptionText,
      source: "azure",
    });

    res.status(201).json({
      status: "success",
      data: {
        id: saved._id.toString(),
        transcription: transcriptionText,
        message: "Azure transcription created successfully",
      },
    });
  }
);
