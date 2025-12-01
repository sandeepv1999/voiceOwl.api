import { Request, Response } from "express";
import { transcriptionService } from "../services/transcriptionService";
import { asyncHandler } from "../middleware/errorHandler";
import { ITranscriptionRequest } from "../types/transcription";

export const createTranscription = asyncHandler(
  async (req: Request<{}, {}, ITranscriptionRequest>, res: Response) => {
    const { audioUrl, language = "en-US" } = req.body;

    const transcription = await transcriptionService.createTranscription(
      audioUrl,
      language
    );

    const { transcription: transcribedText, _id } = transcription;

    res.status(201).json({
      status: "success",
      data: {
        id: _id,
        transcription: transcribedText,
        message: "Transcription created successfully",
      },
    });
  }
);

export const getTranscriptions = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await transcriptionService.getRecentTranscriptions();
    res.status(200).json({
      status: "success",
      count: data?.count || 0,
      items: data?.items || [],
    });
  }
);
