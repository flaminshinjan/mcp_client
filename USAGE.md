# Usage Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
# PostgreSQL Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=vector_db
PG_USER=postgres
PG_PASSWORD=postgres
PG_TABLE_NAME=embeddings

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Optional
SERPER_API_KEY=your_serper_api_key_here
LLM_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=512
LOG_LEVEL=info
```

### 3. Build the Project

```bash
npm run build
```

### 4. Run the MCP Server

```bash
npm start
```

For development with hot reload:

```bash
npm run dev
```

## Running Examples

The project includes a sample CSV file and example client:

```bash
npm run example
```

## MCP Tools Reference

### 1. ingest_csv

Ingest a CSV file and create embeddings in PostgreSQL.

**Parameters:**
- `filePath` (string, required): Path to the CSV file

**Example:**
```json
{
  "name": "ingest_csv",
  "arguments": {
    "filePath": "example-data/sample.csv"
  }
}
```

### 2. search

Search the knowledge base using semantic search.

**Parameters:**
- `query` (string, required): Search query
- `topK` (number, optional): Number of results (default: 5)

**Example:**
```json
{
  "name": "search",
  "arguments": {
    "query": "office furniture",
    "topK": 5
  }
}
```

**Response:**
```json
[
  {
    "id": "sample.csv-3",
    "content": "category: Furniture\nname: Office Chair...",
    "score": 0.85,
    "metadata": { ... }
  }
]
```

### 3. chat

Chat with the knowledge base, getting context-aware responses with optional grounding.

**Parameters:**
- `message` (string, required): User message

**Example:**
```json
{
  "name": "chat",
  "arguments": {
    "message": "What office furniture products are available?"
  }
}
```

**Response:**
```json
{
  "message": "Based on the knowledge base, the following...",
  "sources": [ ... ],
  "grounding": {
    "query": "office furniture",
    "results": [ ... ]
  }
}
```

### 4. get_stats

Get statistics about the PostgreSQL database.

**Parameters:** None

**Example:**
```json
{
  "name": "get_stats",
  "arguments": {}
}
```

### 5. delete_all

Delete all vectors from the PostgreSQL database.

**Parameters:** None

**Example:**
```json
{
  "name": "delete_all",
  "arguments": {}
}
```

## CSV File Format

CSV files should have headers in the first row. All columns will be:
- Combined into a single content string (column: value format)
- Preserved as metadata for filtering and analysis

**Example CSV:**
```csv
product_id,name,category,price
1,Laptop Pro,Electronics,1299.99
2,Wireless Mouse,Electronics,29.99
```

**Generated Content:**
```
product_id: 1
name: Laptop Pro
category: Electronics
price: 1299.99
```

## Workflow Example

1. **Ingest CSV:**
```bash
# Use MCP tool to ingest
ingest_csv {"filePath": "data/products.csv"}
```

2. **Search:**
```bash
# Find relevant products
search {"query": "wireless devices", "topK": 5}
```

3. **Chat:**
```bash
# Get intelligent answers
chat {"message": "What are the best wireless accessories under $50?"}
```

## Integration with Claude Desktop

To use this MCP server with Claude Desktop, add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "csv-embeddings": {
      "command": "node",
      "args": ["/absolute/path/to/dist/index.js"],
      "env": {
        "PG_HOST": "localhost",
        "PG_PORT": "5432",
        "PG_DATABASE": "vector_db",
        "PG_USER": "postgres",
        "PG_PASSWORD": "postgres",
        "PG_TABLE_NAME": "embeddings",
        "OPENAI_API_KEY": "your_key"
      }
    }
  }
}
```

## Customization

### Changing Embedding Model

Edit `.env`:
```
EMBEDDING_MODEL=text-embedding-3-large
EMBEDDING_DIMENSIONS=3072
```

### Changing LLM Model

Edit `.env`:
```
LLM_MODEL=gpt-4
```

### Adjusting Search Parameters

Modify `src/agents/orchestrator.ts`:
```typescript
const results = await this.context.vectorDb.search(queryEmbedding, 10);
```

### Configuring Grounding

Enable/disable grounding by setting `SERPER_API_KEY` in `.env`.

Grounding is automatically triggered when:
- Fewer than 3 relevant results are found
- Grounding is enabled in config

## Troubleshooting

### Pinecone Index Not Ready

The index may take time to initialize. The server waits up to 5 minutes.

### Embedding Dimension Mismatch

Ensure `EMBEDDING_DIMENSIONS` matches your Pinecone index configuration.

### Rate Limiting

If hitting API rate limits:
- Increase batch processing delays
- Use async processing
- Consider caching embeddings

### CSV Parsing Errors

Ensure:
- CSV has headers
- File is properly formatted
- No special characters causing issues

## Performance Tips

1. **Batch Sizes**: Adjust batch sizes for embeddings and upserts
2. **Index Metric**: Use `cosine` for text similarity
3. **Top-K**: Balance between quality and latency
4. **Caching**: Consider caching frequent queries

## Next Steps

- See [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- Check [README.md](./README.md) for overview
- Review source code for implementation details

