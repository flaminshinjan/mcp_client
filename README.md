# CSV to Embeddings MCP Server

A modern, agent-based MCP server with a web chat interface that processes CSV files, creates embeddings, stores them in PostgreSQL with pgvector, and provides semantic search with grounding capabilities via web search.

## Architecture

- **Agent-based**: Modular agents for different responsibilities
- **Scalable**: Clean separation of concerns, easy to extend
- **Type-safe**: Full TypeScript with strict type checking
- **Vector DB**: PostgreSQL with pgvector for embeddings storage and search
- **Web UI**: Modern React/Next.js chat interface

## Features

- 📊 CSV ingestion and parsing
- 🧠 OpenAI embeddings generation
- 🔍 PostgreSQL pgvector storage and semantic search
- 🌐 Web search grounding
- 🤖 Agent-based architecture
- 💬 Modern web chat interface
- 📝 Comprehensive logging

## Quick Start

### 1. Install All Dependencies

```bash
npm run install:all
```

Or install separately:
```bash
npm install          # Backend dependencies
npm run frontend:install  # Frontend dependencies
```

### 2. Configure Environment

Create a `.env` file in the root:
```bash
# PostgreSQL Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=vector_db
PG_USER=postgres
PG_PASSWORD=postgres
PG_TABLE_NAME=embeddings

# OpenAI Configuration
OPENAI_API_KEY=your_openai_key_here
SERPER_API_KEY=your_serper_key_here  # Optional

# Server Configuration
PORT=3030
LOG_LEVEL=info

# Embedding Configuration
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=512
```

⚠️ **Important**: You need PostgreSQL installed with the [pgvector](https://github.com/pgvector/pgvector) extension enabled.

### 3. Build

```bash
npm run build
npm run frontend:build
```

### 4. Run

**Development mode** (with hot reload):
```bash
# Terminal 1: Start HTTP backend server
npm run dev:http

# Terminal 2: Start frontend
npm run frontend:dev
```

**Production mode**:
```bash
npm run start:http  # Backend on port 3030
npm run frontend:build && cd frontend && npm start  # Frontend on port 3000
```

### 5. Open Browser

Navigate to `http://localhost:3000`

## Usage

1. **Upload CSV**: Click "Upload CSV" and select your file
2. **Ask Questions**: Type questions about your data
3. **Get AI Answers**: The system searches embeddings and provides context-aware responses
4. **View Sources**: See which records informed the answer
5. **Web Grounding**: Additional context from web search (if enabled)

## Project Structure

- `src/` - Backend TypeScript source
  - `services/` - Core services (CSV, embeddings, PostgreSQL, etc.)
  - `agents/` - Agent orchestration
  - `httpServer.ts` - HTTP API server
  - `index.ts` - MCP server (optional)
- `frontend/` - Next.js React frontend
  - `app/` - Pages and API routes
  - `page.tsx` - Chat interface
- `example-data/` - Sample CSV files

## API Endpoints

- `POST /api/chat` - Chat with the knowledge base
- `POST /api/ingest` - Upload and ingest CSV
- `POST /api/search` - Semantic search
- `GET /api/stats` - Get index statistics

## Architecture Details

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design.

## License

MIT

