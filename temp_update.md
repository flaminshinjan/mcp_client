Ingest a CSV file and create embeddings in PostgreSQL.

**Parameters:**
- `filePath` (string, required): Path to the CSV file

**Example:**
{
  "name": "ingest_csv",
  "arguments": {
    "filePath": "example-data/sample.csv"
  }
}

### 2. search

Search the knowledge base using semantic search.

**Parameters:**
- `query` (string, required): Search query
- `topK` (number, optional): Number of results (default: 5)

**Example:**
{
  "name": "search",
  "arguments": {
    "query": "office furniture",
    "topK": 5
  }
}

**Response:**
[
  {
    "id": "sample.csv-3",
    "content": "category: Furniture\nname: Office Chair...",
    "score": 0.85,
    "metadata": { ... }
  }
]

### 3. chat

Chat with the knowledge base, getting context-aware responses with optional grounding.

**Parameters:**
- `message` (string, required): User message

**Example:**
{
  "name": "chat",
  "arguments": {
    "message": "What office furniture products are available?"
  }
}

**Response:**
{
  "message": "Based on the knowledge base, the following...",
  "sources": [ ... ],
  "grounding": {
    "query": "office furniture",
    "results": [ ... ]
  }
}

### 4. get_stats

Get statistics about the PostgreSQL database.

**Parameters:** None

**Example:**
{
  "name": "get_stats",
  "arguments": {}
}

### 5. delete_all

Delete all vectors from the PostgreSQL database.

**Parameters:** None

**Example:**
{
  "name": "delete_all",
  "arguments": {}
}
