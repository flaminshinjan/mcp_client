# MCP Architecture & Vector DB Implementation Explained

## Overview

This project implements a **Model Context Protocol (MCP) server** that processes CSV files, creates embeddings, stores them in PostgreSQL with pgvector, and provides semantic search with web search grounding.

## Architecture Flow

```
CSV File → Raw Data Table → Embeddings → Vector DB → Semantic Search → LLM Response
```

## 1. MCP (Model Context Protocol) Implementation

### What is MCP?

MCP is a protocol for building AI agents that can interact with external data sources. In this project:

- **MCP Server** (`src/index.ts`): Implements the MCP protocol with tools like `ingest_csv`, `search`, `chat`
- **HTTP Server** (`src/httpServer.ts`): Wraps the MCP server in a REST API for web frontend
- **Agent Orchestrator** (`src/agents/orchestrator.ts`): Coordinates different agents to process queries

### MCP Tools Available

1. **`ingest_csv`**: Upload and process CSV files
2. **`search`**: Semantic search in the knowledge base
3. **`chat`**: Natural language conversation with context
4. **`get_stats`**: Get database statistics
5. **`delete_all`**: Clear all data

## 2. Data Flow: CSV → Tables → Embeddings

### Step 1: CSV Ingestion

**File**: `src/services/csvIngestion.ts`

```typescript
// Parse CSV file
const { headers, records } = await csvIngestion.parseCSVRaw(filePath);
// Returns: { headers: ['fullName', 'title', ...], records: [{...}, {...}] }
```

**What happens:**
- CSV file is read and parsed
- Headers are extracted (column names)
- Records are converted to objects

### Step 2: Raw Data Storage

**File**: `src/services/csvTableManager.ts`

```typescript
// Create table dynamically based on CSV columns
await csvTableManager.initialize(headers);
// Creates: CREATE TABLE csv_data (fullName TEXT, title TEXT, ...)

// Insert raw records
await csvTableManager.insertRecords(rawRecords);
// Inserts: INSERT INTO csv_data VALUES (...)
```

**PostgreSQL Table: `csv_data`**
```sql
CREATE TABLE csv_data (
  fullName TEXT,
  title TEXT,
  linkedIn TEXT,
  companyName TEXT,
  ...
  created_at TIMESTAMP
);
```

**Purpose**: Store raw CSV data for direct queries and viewing

### Step 3: Content Transformation

**File**: `src/services/csvIngestion.ts` (parseCSV method)

```typescript
// Transform records for embedding
const records = await csvIngestion.parseCSV(filePath);
// Creates: {
//   id: "Ex-Wipro Champion Tracking.csv-0",
//   content: "fullName: Ashish P\ntitle: Engineering Lead...",
//   metadata: { fullName: "Ashish P", title: "...", ... }
// }
```

**What happens:**
- Each CSV row is converted to a text format:
  ```
  fullName: Ashish P
  title: Engineering Lead / Programme Manager
  linkedIn: linkedin.com/in/ashish-p-854343b
  companyName: Lloyds Banking Group
  ...
  ```
- Original data is preserved in `metadata` (JSON)

### Step 4: Embedding Generation

**File**: `src/services/embeddingService.ts`

```typescript
// Generate embeddings for all records
const texts = records.map(r => r.content);
const embeddings = await embeddingService.generateEmbeddings(texts);
// Returns: [[0.123, -0.456, ...], [0.789, 0.012, ...], ...]
// Each embedding is a 512-dimensional vector
```

**What happens:**
1. OpenAI API is called with text content
2. Returns 512-dimensional vectors (numbers representing semantic meaning)
3. Similar concepts have similar vectors (cosine similarity)

**Example:**
```
"Engineering Lead" → [0.123, -0.456, 0.789, ...] (512 numbers)
"Software Manager" → [0.115, -0.451, 0.782, ...] (similar vector)
```

### Step 5: Vector Storage

**File**: `src/services/postgresVectorManager.ts`

```typescript
// Store embeddings in PostgreSQL with pgvector
await vectorManager.upsertEmbeddings(embeddings, records);
```

**PostgreSQL Table: `embeddings`**
```sql
CREATE TABLE embeddings (
  id VARCHAR(255) PRIMARY KEY,
  content TEXT NOT NULL,
  embedding vector(512),  -- pgvector extension
  metadata JSONB,
  created_at TIMESTAMP
);

-- Index for fast similarity search
CREATE INDEX ON embeddings 
USING hnsw (embedding vector_cosine_ops);
```

**Purpose**: 
- Store embeddings for semantic search
- Fast similarity search using HNSW index
- Link back to original data via `metadata`

## 3. Query Flow: User Question → Answer

### Step 1: User Query

```
User: "Who is the CEO of Lloyds Banking Group?"
```

### Step 2: Knowledge Base Search

**File**: `src/agents/searchAgent.ts`

```typescript
// 1. Generate query embedding
const queryEmbedding = await embeddingService.generateEmbedding(query);
// "Who is the CEO..." → [0.234, -0.567, ...]

// 2. Search in PostgreSQL
const results = await vectorDb.search(queryEmbedding, topK=5);
```

**PostgreSQL Query:**
```sql
SELECT id, content, metadata,
       1 - (embedding <=> $1::vector) as similarity
FROM embeddings
ORDER BY embedding <=> $1::vector  -- Cosine distance
LIMIT 5;
```

**What happens:**
- Cosine similarity (`<=>`) calculates distance between query vector and stored vectors
- Returns top 5 most similar records
- Even if exact words don't match, semantically similar content is found

**Example Results:**
```
[
  { id: "...", content: "fullName: Ashish P\ntitle: Engineering Lead...", score: 0.85 },
  { id: "...", content: "fullName: Lokesh Vemana\ntitle: Head of Software...", score: 0.78 },
  ...
]
```

### Step 3: Web Search (if needed)

**File**: `src/agents/webSearchAgent.ts`

```typescript
// Check if web search is needed
const needsWebSearch = webSearchAgent.shouldSearch(query, hasKBResults);

if (needsWebSearch) {
  // Search web using Serper API
  const webResults = await webSearchAgent.search(query);
  // Returns: [{ title: "...", snippet: "...", url: "..." }, ...]
}
```

**When triggered:**
- No KB results found
- Query asks for info not in CSV (CEO, recent news, etc.)
- User explicitly asks for web search

### Step 4: Response Generation

**File**: `src/agents/responseAgent.ts`

```typescript
// Combine KB context + Web context
const contextText = `
=== Knowledge Base Results ===
[1] fullName: Ashish P\ntitle: Engineering Lead...

=== Web Search Results ===
[Web 1] Lloyds Banking Group CEO: Charlie Nunn
Source: https://...
`;

// Generate response with GPT
const response = await llmService.generateResponse(query, contextText);
```

**LLM Prompt:**
```
You are a helpful assistant that answers questions based on provided context.

=== Knowledge Base Results ===
[1] fullName: Ashish P\ntitle: Engineering Lead...

=== Web Search Results ===
[Web 1] Lloyds Banking Group CEO: Charlie Nunn
Source: https://...

Question: Who is the CEO of Lloyds Banking Group?

Provide a clear, concise answer based on the context.
```

**Response:**
```
Based on the web search results, the CEO of Lloyds Banking Group is Charlie Nunn.
```

## 4. Table Interactions

### Normal Table (`csv_data`)

**Purpose**: Store raw CSV data

**Operations:**
```sql
-- View all records
SELECT * FROM csv_data;

-- Filter by company
SELECT * FROM csv_data WHERE "companyName" = 'Lloyds Banking Group';

-- Count records
SELECT COUNT(*) FROM csv_data;
```

**Use Cases:**
- Direct SQL queries
- Data validation
- Reporting
- UI display

### Vector Table (`embeddings`)

**Purpose**: Store embeddings for semantic search

**Operations:**
```sql
-- Vector similarity search
SELECT content, metadata, 
       1 - (embedding <=> '[0.123, -0.456, ...]'::vector) as similarity
FROM embeddings
ORDER BY embedding <=> '[0.123, -0.456, ...]'::vector
LIMIT 5;

-- Get stats
SELECT COUNT(*) FROM embeddings;
```

**Use Cases:**
- Semantic search
- Finding similar content
- Natural language queries

### Relationship Between Tables

```
csv_data (raw data)
    ↓
    ├─→ Direct SQL queries
    └─→ Used as metadata in embeddings table
    
embeddings (vectors)
    ↓
    ├─→ Semantic search
    └─→ Links back to csv_data via metadata.id
```

**Example:**
```sql
-- Find embedding, then get raw data
SELECT e.content, e.metadata, c.*
FROM embeddings e
JOIN csv_data c ON c.id = e.metadata->>'id'
WHERE e.id = 'Ex-Wipro Champion Tracking.csv-0';
```

## 5. Embedding Query Process

### How Embeddings Work

1. **Text → Vector**: Text is converted to numbers
   ```
   "Engineering Lead" → [0.123, -0.456, 0.789, ...] (512 numbers)
   ```

2. **Similarity Calculation**: Cosine similarity between vectors
   ```
   Similarity = 1 - (distance between vectors)
   Range: 0.0 (different) to 1.0 (identical)
   ```

3. **Vector Search**: Find closest vectors
   ```
   Query: "Who is the CEO?"
   Vector: [0.234, -0.567, ...]
   
   Search finds:
   - "CEO of Lloyds" → 0.92 similarity
   - "Head of Software" → 0.45 similarity
   - "Engineering Lead" → 0.32 similarity
   ```

### PostgreSQL pgvector Extension

**Extension**: `vector` (pgvector)

**Features:**
- `vector(512)` type: Stores 512-dimensional vectors
- `<=>` operator: Cosine distance
- `HNSW` index: Fast approximate nearest neighbor search

**Index Benefits:**
- Fast similarity search (milliseconds)
- Scales to millions of vectors
- Efficient memory usage

## 6. Agent Architecture

### Specialized Agents

1. **SearchAgent** (`src/agents/searchAgent.ts`)
   - Handles knowledge base searches
   - Generates query embeddings
   - Returns top-K results

2. **WebSearchAgent** (`src/agents/webSearchAgent.ts`)
   - Determines if web search needed
   - Performs web search via Serper API
   - Returns web results

3. **ResponseAgent** (`src/agents/responseAgent.ts`)
   - Combines KB + Web context
   - Generates LLM response
   - Formats answer

4. **AgentOrchestrator** (`src/agents/orchestrator.ts`)
   - Coordinates all agents
   - Manages query pipeline
   - Handles error cases

### Query Pipeline

```
User Query
    ↓
SearchAgent → Search KB (vector similarity)
    ↓
WebSearchAgent → Check if web search needed
    ↓
    ├─→ Yes: Search web
    └─→ No: Skip
    ↓
ResponseAgent → Combine contexts
    ↓
LLM → Generate answer
    ↓
Response to User
```

## 7. Example: Complete Flow

### Input
```
CSV File: "Ex-Wipro Champion Tracking.csv"
Query: "Who is the CEO of Lloyds Banking Group?"
```

### Process

1. **CSV Ingestion**
   - Parse CSV → 23 records
   - Store in `csv_data` table
   - Transform to content format

2. **Embedding Generation**
   - Generate 23 embeddings (512-dim each)
   - Store in `embeddings` table

3. **Query Processing**
   - Query: "Who is the CEO of Lloyds Banking Group?"
   - Generate query embedding: `[0.234, -0.567, ...]`
   - Search `embeddings` table → Find top 5 similar records
   - Results: Employee records (not CEO info)

4. **Web Search Trigger**
   - Check: "CEO" keyword detected
   - KB results don't contain CEO info
   - **Trigger web search**

5. **Web Search**
   - Serper API: "CEO of Lloyds Banking Group"
   - Results: "Charlie Nunn is the CEO..."

6. **Response Generation**
   - Combine KB results + Web results
   - LLM generates answer: "Based on web search, Charlie Nunn is the CEO..."

7. **Response**
   ```
   {
     "message": "Based on web search, Charlie Nunn is the CEO...",
     "sources": [...KB results...],
     "grounding": {
       "searchQuery": "CEO of Lloyds Banking Group",
       "results": [...web results...]
     }
   }
   ```

## 8. Key Benefits

1. **Dual Storage**: Raw data + Embeddings
   - Raw data: Direct queries, validation
   - Embeddings: Semantic search, natural language

2. **Semantic Search**: Finds meaning, not just keywords
   - "Engineering Lead" matches "Software Manager"
   - "CEO" searches web when not in KB

3. **Agent-Based**: Modular, scalable architecture
   - Each agent has specific responsibility
   - Easy to extend and modify

4. **PostgreSQL + pgvector**: 
   - Single database for both tables
   - Fast vector similarity search
   - SQL queries for raw data

5. **Web Grounding**: 
   - Fills gaps in knowledge base
   - Provides current/recent information
   - Enhanced responses

## Summary

- **MCP**: Protocol for AI agents to interact with data
- **Raw Table**: Stores CSV data for direct queries
- **Vector Table**: Stores embeddings for semantic search
- **Embeddings**: 512-dimensional vectors representing text meaning
- **Agents**: Specialized components (Search, Web, Response)
- **Query Flow**: KB search → Web search (if needed) → LLM response

This architecture provides both structured data access and semantic search capabilities, making it powerful for knowledge base queries.

