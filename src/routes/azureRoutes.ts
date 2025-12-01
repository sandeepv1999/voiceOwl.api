import { Router } from 'express';
import { createAzureTranscription } from '../controllers/azureTranscription';
import { validateAzureTranscriptionRequest } from '../middleware/validator';

const router = Router();

router.post(
  '/azure-transcription',
  validateAzureTranscriptionRequest,
  createAzureTranscription
);

export default router;

