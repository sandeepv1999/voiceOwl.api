import { Router } from 'express';
import {
  createTranscription,
  getTranscriptions,
} from '../controllers/transcription';
import { validateTranscriptionRequest } from '../middleware/validator';

const router = Router();

router.post(
  '/transcription',
  validateTranscriptionRequest,
  createTranscription
);

router.get('/transcriptions', getTranscriptions);

export default router;

