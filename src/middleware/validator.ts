import { Request, Response, NextFunction } from 'express';
import { createError } from './errorHandler';
import {audioService} from '../services/audioService'

export const validateTranscriptionRequest = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { audioUrl } = req.body;

  if (!audioUrl) {
    return next(createError('audioUrl is required', 400));
  }

  if (typeof audioUrl !== 'string') {
    return next(createError('audioUrl must be a string', 400));
  }

  if (!audioService.validateAudioUrl(audioUrl)) {
    return next(createError('Invalid audioUrl format. Must be a valid HTTP/HTTPS URL', 400));
  }

  next();
};

export const validateAzureTranscriptionRequest = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  validateTranscriptionRequest(req, res, (err) => {
    if (err) return next(err);

    const { language } = req.body;

    if (language && typeof language !== 'string') {
      return next(createError('language must be a string', 400));
    }

    // Validate language format (e.g., en-US, fr-FR)
    if (language && !/^[a-z]{2}-[A-Z]{2}$/.test(language)) {
      return next(createError('Invalid language format. Expected format: en-US, fr-FR, etc.', 400));
    }

    next();
  });
};

