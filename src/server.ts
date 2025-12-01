import http from "http";
import app from "./app";
import { connectDatabase } from "./config/database";
import { webSocketService } from "./services/websocketService";

const PORT = process.env.PORT || 3000;

// Create HTTP server
const server = http.createServer(app);

// Start server function
const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Initialize WebSocket service
    webSocketService.initialize(server);

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`WebSocket server ready on ws://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

// Graceful shutdown handler
const shutdown = async (signal: string) => {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => {
    webSocketService.close();
    console.log("💤 Server closed");
    process.exit(0);
  });
};

// Listen for termination signals
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Start the server
startServer();
