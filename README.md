# VoiceOwl API

A minimal API service for audio transcription built with Node.js, TypeScript, Express, and MongoDB. This service accepts audio file URLs, mocks transcription, and stores results in MongoDB.

## 🚀 Features

- **POST /api/transcription** - Create a transcription from an audio URL
- **GET /api/transcriptions** - Fetch transcriptions from the last 30 days
- **POST /api/azure-transcription** - Create transcription using Azure Speech Service (mocked)
- **WebSocket Support** - Real-time voice streaming transcription
- **Error Handling** - Comprehensive error handling with retry logic
- **TypeScript** - Fully typed codebase
- **Testing** - Jest test suite included

## 📋 Prerequisites

- Node.js (v18 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## 🛠️ Installation

1. Clone the repository and navigate to the backend directory:

```bash
cd voiceOwl.api
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/voiceowl
AZURE_SPEECH_KEY=your_azure_speech_key_here
AZURE_SPEECH_REGION=your_azure_region_here
WS_PORT=3001
```

4. Make sure MongoDB is running locally, or update `MONGO_URI` to point to your MongoDB Atlas cluster.

## 🏃 Running the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

## 📡 API Endpoints

### Health Check

```
GET /health
```

Returns the API status.

### Create Transcription

```
POST /api/transcription
Content-Type: application/json

{
  "audioUrl": "https://example.com/sample.mp3"
}
```

**Response:**

```json
{
  "status": "success",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "message": "Transcription created successfully"
  }
}
```

### Get Recent Transcriptions

```
GET /api/transcriptions
```

**Response:**

```json
{
  "status": "success",
  "count": 2,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "audioUrl": "https://example.com/sample.mp3",
      "transcription": "Transcribed text from https://example.com/sample.mp3",
      "source": "mock",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### Create Azure Transcription

```
POST /api/azure-transcription
Content-Type: application/json

{
  "audioUrl": "https://example.com/sample.mp3",
  "language": "en-US"
}
```

**Supported Languages:**

- `en-US` - English (US)
- `fr-FR` - French (France)
- `es-ES` - Spanish (Spain)

**Response:**

```json
{
  "status": "success",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "message": "Azure transcription created successfully",
    "transcription": "Azure transcribed text from https://example.com/sample.mp3 (English)"
  }
}
```

## 🧪 Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate coverage report:

```bash
npm run test:coverage
```

## 📁 Code Structure

```
voiceOwl.api/
├── src/
│   ├── config/              # Configuration files
│   │   └── database.ts      # MongoDB connection
│   ├── controllers/         # Route controllers
│   │   ├── transcriptionController.ts
│   │   └── azureTranscriptionController.ts
│   ├── services/           # Business logic
│   │   ├── audioService.ts
│   │   ├── transcriptionService.ts
│   │   ├── azureSpeechService.ts
│   │   └── websocketService.ts
│   ├── models/             # MongoDB models
│   │   └── Transcription.ts
│   ├── routes/             # Express routes
│   │   ├── transcriptionRoutes.ts
│   │   └── azureRoutes.ts
│   ├── middleware/         # Middleware functions
│   │   ├── errorHandler.ts
│   │   └── validator.ts
│   ├── types/              # TypeScript interfaces
│   │   ├── transcription.types.ts
│   │   └── websocket.types.ts
│   ├── utils/              # Utility functions
│   │   └── retry.ts
│   ├── app.ts              # Express app setup
│   └── server.ts           # Server entry point
├── tests/                  # Test files
│   ├── transcription.test.ts
│   ├── transcriptionController.test.ts
│   └── azureTranscription.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

## 🔍 Assumptions Made

1. **Audio Download**: The audio download is mocked for evaluation purposes. In production, this would actually download and validate audio files.

2. **Transcription**: Used gemini as default transcription and returns transcribe text. In production, this would use a real transcription service.

3. **Azure Integration**: Azure Speech Service used with credential to transcribe the audio.

4. **WebSocket**: WebSocket implementation accepts mocked audio chunks and returns partial transcriptions. In production, this would process real audio streams.

5. **Error Handling**: Network errors are simulated. Real-world scenarios would handle various HTTP status codes and network conditions.

6. **MongoDB**: Uses local MongoDB by default. Can be easily switched to MongoDB Atlas.

## 📊 MongoDB Indexing Strategy

### Current Indexes

The `Transcription` model includes the following indexes:

1. **Single Field Index on `createdAt`** (ascending)

   ```javascript
   TranscriptionSchema.index({ createdAt: 1 });
   ```

2. **Single Field Index on `createdAt`** (descending)

   ```javascript
   TranscriptionSchema.index({ createdAt: -1 });
   ```

### Indexing for 100M+ Records

For a dataset with 100M+ records, the following indexing strategy would be optimal:

#### Recommended Compound Index

```javascript
TranscriptionSchema.index({ createdAt: -1, source: 1 });
```

**Why this index?**

- The query filters by `createdAt >= (now - 30 days)` and sorts by `createdAt DESC`
- The descending index on `createdAt` allows MongoDB to efficiently:
  1. Use the index to find documents within the date range
  2. Return results in sorted order without an additional sort operation
- Adding `source` as a second field enables filtering by source type if needed in future queries

#### Additional Considerations

1. **TTL Index** (if old data can be deleted):

   ```javascript
   TranscriptionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // 30 days
   ```

2. **Partial Index** (if querying only specific sources):

   ```javascript
   TranscriptionSchema.index(
     { createdAt: -1 },
     { partialFilterExpression: { source: "azure" } }
   );
   ```

3. **Sharding Strategy** (for very large datasets):
   - Shard by `createdAt` for time-based distribution
   - Use range-based sharding to distribute data across shards

## 🚀 Scalability Design (10k+ Concurrent Requests)

To handle 10k+ concurrent requests, the following architectural changes would be implemented:

### 1. **Horizontal Scaling with Load Balancer**

- Deploy multiple API instances behind a load balancer (e.g., AWS ALB, NGINX)
- Use round-robin or least-connections algorithm
- Implement health checks to route traffic only to healthy instances

### 2. **Redis Caching Layer**

- Cache frequently accessed transcriptions by ID
- Cache recent transcriptions list (last 30 days) with TTL
- Reduce database load for read-heavy operations
- Implementation:
  ```typescript
  // Cache transcription by ID (TTL: 1 hour)
  // Cache recent transcriptions list (TTL: 5 minutes)
  ```

### 3. **Message Queue for Async Processing**

- Use RabbitMQ or Redis Queue for transcription processing
- Decouple HTTP request handling from transcription processing
- Benefits:
  - Immediate response to clients (return job ID)
  - Better error handling and retry mechanisms
  - Ability to process transcriptions in batches
  - Horizontal scaling of workers

### 4. **Database Connection Pooling**

- Configure MongoDB connection pool size appropriately
- Use connection pooling libraries (Mongoose handles this)
- Monitor and tune pool size based on load

### 5. **Containerization with Docker**

- Dockerize the application for consistent deployments
- Use Docker Compose for local development
- Enable easy horizontal scaling in container orchestration platforms

### 6. **Auto-scaling**

- Implement auto-scaling based on CPU/memory metrics
- Use Kubernetes HPA or AWS Auto Scaling Groups
- Scale based on request queue length

### 7. **CDN for Static Assets** (if applicable)

- Serve static files through CDN
- Reduce server load

### 8. **Rate Limiting**

- Implement rate limiting per IP/user
- Prevent abuse and ensure fair resource distribution
- Use Redis for distributed rate limiting

### 9. **Database Read Replicas**

- Use MongoDB read replicas for GET requests
- Distribute read load across multiple database instances
- Write to primary, read from replicas

### 10. **Monitoring and Observability**

- Implement comprehensive logging (Winston, Pino)
- Add APM tools (New Relic, Datadog)
- Monitor key metrics: response times, error rates, queue lengths

## 🔧 Production Improvements

1. **Security**

   - Implement authentication and authorization (JWT, OAuth2)
   - Add request rate limiting
   - Input sanitization and validation
   - HTTPS enforcement
   - CORS configuration for specific origins

2. **Error Handling**

   - Structured logging with correlation IDs
   - Error tracking (Sentry, Rollbar)
   - Graceful degradation for external service failures

3. **Performance**

   - Implement response compression (gzip)
   - Add HTTP caching headers
   - Optimize database queries
   - Use connection pooling effectively

4. **Testing**

   - Increase test coverage to 80%+
   - Add integration tests
   - Add E2E tests
   - Performance/load testing

5. **Documentation**

   - API documentation with Swagger/OpenAPI
   - Code documentation with JSDoc
   - Architecture decision records (ADRs)

6. **CI/CD**

   - Automated testing pipeline
   - Automated deployments
   - Blue-green or canary deployments

7. **Real Azure Integration**

   - Replace mock Azure service with actual Azure Speech SDK
   - Implement proper authentication
   - Handle Azure-specific errors and retries

8. **Real Audio Processing**
   - Implement actual audio file download
   - Audio format validation
   - Audio preprocessing (format conversion, normalization)

## 📝 Environment Variables

| Variable           | Description                          | Default                              |
| ------------------ | ------------------------------------ | ------------------------------------ |
| `PORT`             | Server port                          | `3002`                               |
| `NODE_ENV`         | Environment (development/production) | `development`                        |
| `MONGO_URI`        | MongoDB connection string            | `mongodb://localhost:27017/voiceowl` |
| `AZURE_SPEECH_KEY` | Azure Speech Service API key         | -                                    |
| `AZURE_REGION`     | Azure Speech Service region          | -                                    |
| `WS_PORT`          | WebSocket server port                | `3002`                               |

## 🤝 Contributing

This is an evaluation project. For production use, please follow the improvements outlined above.

## 📄 License

ISC
