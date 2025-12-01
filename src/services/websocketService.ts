import { WebSocketServer } from "ws";
import { Server } from "http";
import { StreamingSession } from "../models/streamingSession";
import { v4 as uuidv4 } from "uuid";
import { DateTime } from "luxon";

// Convert Buffer → Float32Array
function bufferToFloat32(buffer: Buffer): Float32Array {
  const int16 = new Int16Array(
    buffer.buffer,
    buffer.byteOffset,
    buffer.length / 2
  );
  const floatData = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    floatData[i] = int16[i] / 32768;
  }
  return floatData;
}

class WebSocketService {
  private wss: WebSocketServer | null = null;

  initialize(server: Server) {
    this.wss = new WebSocketServer({ server, path: "/ws" });

    this.wss.on("connection", async (ws) => {
      console.log("Client connected 🎉");

      // Generate a session ID for this connection
      const sessionId = uuidv4();

      // Create session in Mongo
      const session = await StreamingSession.create({
        sessionId,
        startedAt: DateTime.now().toJSDate(),
        chunkCount: 0,
      });

      ws.on("message", async (chunk: Buffer) => {
        const floatData = bufferToFloat32(chunk);

        // Increment chunk count
        session.chunkCount++;

        // Transcribe (mock or real)
        const text = fakeTranscribe(floatData);
        ws.send(JSON.stringify({ partial: text }));
      });

      ws.on("close", async () => {
        console.log("Client disconnected");

        session.endedAt = DateTime.now().toJSDate();
        session.totalDuration =
          (session.endedAt.getTime() - session.startedAt.getTime()) / 1000;
        await session.save();
      });
    });

    console.log("WebSocket service initialized");
  }

  close() {
    this.wss?.close();
  }
}

// Mock transcription API
function fakeTranscribe(_chunk: any) {
  return "User is speaking… (mocked)";
}

export const webSocketService = new WebSocketService();
