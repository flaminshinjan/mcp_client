# Project Structure

```
mcp_client/
│
├── 📄 Configuration Files
│   ├── package.json              # Dependencies and scripts
│   ├── tsconfig.json             # TypeScript configuration
│   ├── .env.example              # Environment variables template
│   ├── .gitignore                # Git ignore rules
│   └── .cursorignore             # Cursor ignore rules
│
├── 📚 Documentation
│   ├── README.md                 # Project overview and setup
│   ├── ARCHITECTURE.md           # System architecture details
│   ├── USAGE.md                  # Usage guide and examples
│   └── PROJECT_STRUCTURE.md      # This file
│
├── 🔧 Source Code (src/)
│   │
│   ├── index.ts                  # MCP server entry point
│   │
│   ├── types/
│   │   └── index.ts              # TypeScript type definitions
│   │
│   ├── utils/
│   │   ├── config.ts             # Configuration loader
│   │   └── logger.ts             # Winston logging setup
│   │
│   ├── services/
│   │   ├── csvIngestion.ts       # CSV parsing and processing
│   │   ├── embeddingService.ts   # OpenAI embeddings
│   │   ├── postgresVectorManager.ts  # PostgreSQL pgvector operations
│   │   ├── groundingService.ts   # Web search grounding
│   │   └── llmService.ts         # LLM response generation
│   │
│   └── agents/
│       └── orchestrator.ts       # Agent orchestration logic
│
├── 📦 Build Output
│   └── dist/                     # Compiled JavaScript (generated)
│
├── 📊 Example Data
│   └── example-data/
│       └── sample.csv            # Sample CSV for testing
│
└── 🧪 Client Examples
    └── client-example.ts         # Example MCP client usage

```

## Key Files Explained

### Entry Point

**src/index.ts**
- Main MCP server implementation
- Registers tools and handlers
- Manages service initialization
- Handles server lifecycle

### Type Definitions

**src/types/index.ts**
- Zod schemas for validation
- TypeScript interfaces
- Configuration types
- Agent state types

### Services

**csvIngestion.ts**
- CSV file parsing
- Record transformation
- Metadata extraction
- File validation

**embeddingService.ts**
- OpenAI API integration
- Single/batch embedding generation
- Error handling
- Rate limit management

**postgresVectorManager.ts**
- Table initialization with pgvector
- Vector upsert operations
- Semantic search
- Index management
- Statistics retrieval

**groundingService.ts**
- Serper API integration
- Web search execution
- Result formatting
- Fallback handling

**llmService.ts**
- GPT API integration
- Context-aware generation
- Response formatting

### Agent Logic

**orchestrator.ts**
- Query processing pipeline
- Context gathering
- Response synthesis
- Decision making

### Utilities

**config.ts**
- Environment variable loading
- Configuration validation
- Schema validation
- Error handling

**logger.ts**
- Winston setup
- Structured logging
- Multiple transports
- Log levels

## Data Flow

```
CSV File → Ingestion → Embeddings → PostgreSQL
                                           ↓
User Query → Search → Context → LLM → Response
                              ↓
                       Grounding (optional)
```

## Adding New Features

### New Service
1. Create file in `src/services/`
2. Export class with clear interface
3. Add to types if needed
4. Integrate in orchestrator

### New Tool
1. Add handler in `src/index.ts`
2. Define schema
3. Add documentation
4. Test with client

### New Agent Capability
1. Extend `orchestrator.ts`
2. Add decision logic
3. Integrate services
4. Update types

## Development Workflow

1. **Edit**: Make changes in `src/`
2. **Type-check**: `npm run type-check`
3. **Build**: `npm run build`
4. **Test**: `npm run example`
5. **Run**: `npm start` or `npm run dev`

## Dependencies

### Production
- `@modelcontextprotocol/sdk`: MCP protocol
- `pg`: PostgreSQL client with pgvector support
- `openai`: Embeddings and LLM
- `csv-parse`: CSV parsing
- `dotenv`: Configuration
- `winston`: Logging
- `zod`: Validation

### Development
- `typescript`: Type checking
- `tsx`: Development runner
- `@types/*`: Type definitions

## Build Output

After running `npm run build`:

```
dist/
├── index.js              # Compiled entry point
├── types/
├── utils/
├── services/
└── agents/
```

## Environment Setup

Required `.env` variables:
- `PINECONE_API_KEY`
- `PINECONE_INDEX_NAME`
- `OPENAI_API_KEY`
- `SERPER_API_KEY` (optional)

## Testing

Run the example client:
```bash
npm run example
```

This demonstrates:
1. CSV ingestion
2. Semantic search
3. Chat functionality
4. Statistics retrieval

## Scaling Considerations

### Current
- Single process
- In-memory state (minimal)
- External database (PostgreSQL)
- Stateless services

### Future
- Horizontal scaling ready
- Add caching layer
- Database integration
- Multi-index support
- Agent pools

