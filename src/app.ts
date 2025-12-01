import express, { Application, Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import transcriptionRoutes from "./routes/transcriptionRoutes";
import azureRoutes from "./routes/azureRoutes";
import { errorHandler } from "./middleware/errorHandler";

// Load environment variables

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "VoiceOwl API is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api", transcriptionRoutes);
app.use("/api", azureRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    status: "error",
    message: "Route not found",
  });
});

// Global error handler (must be last)
app.use(errorHandler);

export default app;
