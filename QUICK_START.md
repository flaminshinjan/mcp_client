# Quick Start Guide

Get your CSV Embeddings MCP Server with chat interface running in minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- PostgreSQL installed with [pgvector](https://github.com/pgvector/pgvector) extension
- OpenAI API key
- (Optional) Serper API key for web grounding

## 5-Minute Setup

### Step 1: Setup PostgreSQL with pgvector

1. **Install PostgreSQL** (if not installed)
   - macOS: `brew install postgresql@15`
   - Install pgvector: `CREATE EXTENSION vector;`

2. **OpenAI** (https://platform.openai.com/)
   - Sign up/login
   - Go to API keys section
   - Create new secret key

3. **Serper** (Optional - https://serper.dev/)
   - Sign up for free tier
   - Get API key

### Step 2: Configure Environment

Create a `.env` file in the root directory:

```bash
# Copy from example
cp .env.example .env
```

Then edit `.env` with your credentials:

```env
# PostgreSQL Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=vector_db
PG_USER=postgres
PG_PASSWORD=postgres
PG_TABLE_NAME=embeddings

# OpenAI Configuration
OPENAI_API_KEY=your_openai_key_here
SERPER_API_KEY=your_serper_key_here

# Server Configuration
PORT=3030
LOG_LEVEL=info

# Embedding Configuration
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=512
```

### Step 3: Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

Or use the convenience command:
```bash
npm run install:all
```

### Step 4: Build

```bash
# Build backend
npm run build

# Build frontend
npm run frontend:build
```

### Step 5: Run

Open two terminal windows:

**Terminal 1 - Backend:**
```bash
npm run dev:http
```

**Terminal 2 - Frontend:**
```bash
npm run frontend:dev
```

### Step 6: Test

1. Open browser to `http://localhost:3000`
2. Click "Upload CSV"
3. Select a CSV file (use `example-data/sample.csv` to test)
4. Wait for "Successfully ingested X records"
5. Type a question like "What office furniture is available?"
6. Get AI-powered answer!

## Troubleshooting

### "Port already in use"
```bash
# Find and kill process on port 3030
lsof -ti:3030 | xargs kill -9

# Or change PORT in .env
```

### "Failed to initialize PostgreSQL"
- Check PostgreSQL is running: `brew services list` (macOS) or `pg_isready`
- Verify pgvector extension is installed: `psql -d your_db -c '\dx'`
- Check database credentials are correct in `.env`
- Ensure database exists: `createdb vector_db` (if using default)

### "No records found"
- Upload a CSV file first
- Make sure CSV has headers
- Check backend logs for ingestion errors

### Frontend can't connect to backend
- Ensure backend is running on port 3030
- Check `MCP_SERVER_URL` in frontend/.env.local
- Try refreshing browser

## Sample Queries

After uploading `example-data/sample.csv`, try:

- "What office furniture products are available?"
- "Show me wireless devices under $50"
- "What electronics are the most expensive?"
- "List all products with USB"

## Next Steps

- See [README.md](./README.md) for full documentation
- Read [ARCHITECTURE.md](./ARCHITECTURE.md) to understand the system
- Check [USAGE.md](./USAGE.md) for advanced usage

## Production Deployment

For production:

1. Build everything:
```bash
npm run build
npm run frontend:build
```

2. Set production environment variables

3. Use process manager:
```bash
# Using PM2
npm install -g pm2
pm2 start dist/http.js --name backend
pm2 start frontend/.next/standalone --name frontend
```

Or use Docker, deploy to Vercel/Netlify, etc.

## Need Help?

- Check logs in terminal output
- Review error messages carefully
- Verify all API keys are valid
- Ensure Node.js version is 18+

Happy chatting with your data! 🚀

