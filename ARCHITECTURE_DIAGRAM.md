# Architecture Diagram

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    CSV File Ingestion                            │
│                    "Ex-Wipro Champion Tracking.csv"             │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              CSV Ingestion Service                               │
│  • Parse CSV file                                                │
│  • Extract headers: [fullName, title, companyName, ...]         │
│  • Create records: [{fullName: "Ashish P", ...}, ...]          │
└─────────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
┌───────────────────────────┐  ┌──────────────────────────┐
│   Raw Data Table          │  │  Content Transformation  │
│   (csv_data)             │  │  • Convert to text format │
│                           │  │  • "fullName: Ashish P"  │
│  fullName | title | ...   │  │  • Preserve metadata     │
│  ──────────────────────   │  │                          │
│  Ashish P | Eng Lead | ...│  │                          │
│  Siva M.  | SW Eng  | ...│  │                          │
│  ...       | ...     | ...│  │                          │
└───────────────────────────┘  └──────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────┐
│              Embedding Service (OpenAI)                          │
│  • Generate embeddings for each record                          │
│  • "fullName: Ashish P\ntitle: Eng Lead..."                     │
│    ↓                                                             │
│  • [0.123, -0.456, 0.789, ..., 0.234] (512 numbers)            │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Vector Table (embeddings)                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ id  | content          | embedding (vector) | metadata │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ 0   | "fullName: ..."  | [0.123, -0.456, ...] | {...}  │   │
│  │ 1   | "fullName: ..."  | [0.789, 0.012, ...]  | {...}  │   │
│  │ ... | ...              | ...                  | ...    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Index: HNSW (vector_cosine_ops) for fast similarity search     │
└─────────────────────────────────────────────────────────────────┘
```

## Query Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    User Query                                   │
│              "Who is the CEO of Lloyds?"                        │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Agent Orchestrator                                  │
│  Coordinates: SearchAgent → WebSearchAgent → ResponseAgent      │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Step 1: SearchAgent                                │
│  • Generate query embedding                                     │
│    "Who is the CEO..." → [0.234, -0.567, ...]                   │
│  • Search embeddings table                                       │
│    SELECT * FROM embeddings                                      │
│    ORDER BY embedding <=> '[0.234, ...]'::vector               │
│    LIMIT 5                                                       │
│  • Results: Employee records (not CEO)                           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Step 2: WebSearchAgent (Decision)                  │
│  • Check: "CEO" keyword detected                                │
│  • Check: KB results don't contain CEO info                     │
│  • Decision: ✅ NEEDS WEB SEARCH                                │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Step 3: WebSearchAgent (Search)                   │
│  • Call Serper API: "CEO of Lloyds Banking Group"               │
│  • Results:                                                      │
│    [{                                                           │
│      title: "Lloyds Banking Group CEO: Charlie Nunn",          │
│      snippet: "Charlie Nunn has been CEO since 2021...",        │
│      url: "https://..."                                         │
│    }, ...]                                                       │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Step 4: ResponseAgent                               │
│  • Combine contexts:                                             │
│    === Knowledge Base Results ===                               │
│    [1] fullName: Ashish P\ntitle: Engineering Lead...          │
│                                                                  │
│    === Web Search Results ===                                   │
│    [Web 1] Lloyds Banking Group CEO: Charlie Nunn               │
│    Charlie Nunn has been CEO since 2021...                       │
│    Source: https://...                                           │
│  • Send to LLM (GPT-4o-mini)                                   │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Step 5: LLM Response Generation                    │
│  • GPT analyzes both KB and Web contexts                        │
│  • Generates answer:                                             │
│    "Based on web search results, Charlie Nunn is the CEO..."     │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              Final Response to User                              │
│  {                                                              │
│    message: "Charlie Nunn is the CEO...",                       │
│    sources: [...KB results...],                                  │
│    grounding: {                                                  │
│      searchQuery: "CEO of Lloyds Banking Group",                │
│      results: [...web results...]                                │
│    }                                                             │
│  }                                                               │
└─────────────────────────────────────────────────────────────────┘
```

## Table Interaction Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    PostgreSQL Database                          │
│                         (vector_db)                             │
└─────────────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┴───────────────┐
            ▼                               ▼
┌───────────────────────────┐  ┌──────────────────────────┐
│   Normal Table            │  │   Vector Table           │
│   (csv_data)             │  │   (embeddings)            │
│                           │  │                          │
│  Purpose:                │  │  Purpose:                │
│  • Direct SQL queries     │  │  • Semantic search       │
│  • Data validation        │  │  • Vector similarity    │
│  • Reporting             │  │  • Natural language      │
│                           │  │                          │
│  Columns:                 │  │  Columns:                │
│  • fullName (TEXT)        │  │  • id (VARCHAR)          │
│  • title (TEXT)           │  │  • content (TEXT)        │
│  • companyName (TEXT)     │  │  • embedding (vector)   │
│  • linkedIn (TEXT)       │  │  • metadata (JSONB)      │
│  • ...                    │  │                          │
│                           │  │                          │
│  Operations:              │  │  Operations:             │
│  • SELECT * FROM csv_data │  │  • Vector similarity    │
│  • WHERE company = '...'  │  │  • ORDER BY embedding   │
│  • COUNT(*)               │  │  • Fast HNSW index       │
│                           │  │                          │
│  Example:                 │  │  Example:                │
│  SELECT * FROM csv_data   │  │  SELECT content,         │
│  WHERE "companyName" =    │  │         1 - (embedding  │
│    'Lloyds Banking Group' │  │            <=> $1::vector)│
│                           │  │  FROM embeddings         │
│                           │  │  ORDER BY embedding <=>  │
│                           │  │  LIMIT 5                 │
└───────────────────────────┘  └──────────────────────────┘
            │                               │
            └───────────────┬───────────────┘
                            ▼
                    ┌───────────────┐
                    │  Relationship │
                    │  embeddings.metadata.id → csv_data.id │
                    └───────────────┘
```

## Agent Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Agent Orchestrator                            │
│              (orchestrator.ts)                                   │
│  • Coordinates all agents                                        │
│  • Manages query pipeline                                        │
│  • Handles errors                                                │
└─────────────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            ▼               ▼               ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│  SearchAgent     │ │  WebSearchAgent  │ │  ResponseAgent   │
│  (searchAgent.ts)│ │(webSearchAgent.ts)│ │(responseAgent.ts)│
│                  │ │                  │ │                  │
│  Responsibilities│ │  Responsibilities│ │  Responsibilities│
│  • Generate      │ │  • Check if web  │ │  • Combine KB +  │
│    query embed   │ │    search needed │ │    Web context   │
│  • Search vector │ │  • Perform web   │ │  • Generate LLM  │
│    DB            │ │    search        │ │    response      │
│  • Return top-K  │ │  • Return web    │ │  • Format answer │
│    results       │ │    results       │ │                  │
│                  │ │                  │ │                  │
│  Uses:           │ │  Uses:           │ │  Uses:           │
│  • VectorDB      │ │  • Grounding     │ │  • LLM Service   │
│  • Embedding     │ │    Service       │ │                  │
│    Service       │ │  • Serper API    │ │                  │
└──────────────────┘ └──────────────────┘ └──────────────────┘
```

## Embedding Query Process

```
┌─────────────────────────────────────────────────────────────────┐
│              1. Text Input                                        │
│              "Engineering Lead"                                   │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              2. OpenAI Embedding API                             │
│              • Model: text-embedding-3-small                      │
│              • Dimensions: 512                                    │
│              • Returns: [0.123, -0.456, 0.789, ...]             │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              3. Store in PostgreSQL                              │
│              INSERT INTO embeddings                              │
│              VALUES (id, content, '[0.123, ...]'::vector, ...)   │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              4. Query Time                                        │
│              Query: "Software Manager"                           │
│              ↓                                                    │
│              Generate embedding: [0.115, -0.451, ...]           │
│              ↓                                                    │
│              Calculate similarity:                               │
│              similarity = 1 - cosine_distance(                  │
│                [0.115, ...],  -- Query vector                    │
│                [0.123, ...]   -- Stored vector                   │
│              )                                                    │
│              Result: 0.92 (very similar!)                        │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              5. Return Top-K Results                              │
│              ORDER BY similarity DESC                            │
│              LIMIT 5                                              │
│              • Returns semantically similar content               │
│              • Even if exact words don't match                   │
└─────────────────────────────────────────────────────────────────┘
```

## Key Concepts

### 1. Embeddings = Semantic Meaning
- Text is converted to numbers (vectors)
- Similar concepts have similar vectors
- Enables semantic search (meaning, not keywords)

### 2. Vector Similarity = Cosine Distance
- Measures how similar two vectors are
- Range: 0.0 (different) to 1.0 (identical)
- Fast calculation with pgvector

### 3. Dual Storage Strategy
- **Raw Table**: Direct SQL queries, validation
- **Vector Table**: Semantic search, natural language

### 4. Agent Pattern
- Each agent has single responsibility
- Orchestrator coordinates them
- Easy to extend and test

### 5. Web Grounding
- Fills gaps in knowledge base
- Provides current/recent info
- Enhanced responses

