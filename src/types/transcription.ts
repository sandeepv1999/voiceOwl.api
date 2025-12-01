export interface ITranscriptionRequest {
  audioUrl: string;
  language?: string;
}

export interface ITranscriptionResponse {
  id: string;
  message?: string;
}

export interface ITranscriptionDocument {
  _id: string;
  audioUrl: string;
  transcription: string;
  source?: string;
  createdAt: Date;
}
