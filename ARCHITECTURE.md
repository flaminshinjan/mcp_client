# Architecture Overview

## System Architecture

This project implements a modern, agent-based MCP (Model Context Protocol) server for CSV to embeddings processing with semantic search and grounding capabilities.

## High-Level Design

```
┌─────────────────────────────────────────────────────────────────┐
│                        MCP Server                                │
│                         (index.ts)                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Agent Orchestrator                            │
│                  (agents/orchestrator.ts)                       │
│  • Query Processing Pipeline                                    │
│  • Context Management                                           │
│  • Response Generation                                          │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
┌─────────────────────────┐      ┌──────────────────────────┐
│   Data Ingestion        │      │   Search & Retrieval     │
│  • CSV Parsing          │      │  • Embedding Generation  │
│  • Record Processing    │      │  • Vector Search         │
└─────────────────────────┘      │  • Context Building      │
              │                  └──────────────────────────┘
              ▼                               │
┌─────────────────────────┐                  │
│   Embedding Service     │                  │
│  • OpenAI Embeddings    │◄─────────────────┘
│  • Batch Processing     │
└─────────────────────────┘
              │
              ▼
┌─────────────────────────┐
│  PostgreSQL + pgvector  │
│  • Vector Storage       │
│  • Semantic Search      │
│  • Index Management     │
└─────────────────────────┘
              │
              ▼
┌─────────────────────────┐
│      Grounding          │
│  • Web Search           │
│  • Result Enhancement   │
│  • Optional Fallback    │
└─────────────────────────┘
```

## Components

### 1. Services Layer

#### CSV Ingestion Service
- **Purpose**: Parse and validate CSV files
- **Responsibilities**:
  - File validation and reading
  - Record parsing and transformation
  - Metadata extraction
  - Error handling

#### Embedding Service
- **Purpose**: Generate embeddings from text
- **Responsibilities**:
  - OpenAI API integration
  - Batch processing
  - Single and bulk embedding generation
  - Rate limit handling

#### PostgreSQL Vector Manager
- **Purpose**: Vector database operations using pgvector
- **Responsibilities**:
  - Table initialization with pgvector extension
  - Vector upsertion
  - Semantic search using cosine similarity
  - Table statistics
  - Vector deletion

#### Grounding Service
- **Purpose**: Web search for additional context
- **Responsibilities**:
  - Serper API integration
  - Query enhancement
  - Result formatting
  - Fallback handling

#### LLM Service
- **Purpose**: Generate natural language responses
- **Responsibilities**:
  - GPT API integration
  - Context-aware generation
  - Response formatting

### 2. Agent Layer

#### Agent Orchestrator
- **Purpose**: Coordinate between services
- **Responsibilities**:
  - Query processing pipeline
  - Context gathering
  - Response synthesis
  - Decision making (grounding)

### 3. Infrastructure Layer

#### Configuration Management
- Environment variable loading
- Configuration validation
- Schema-based type safety

#### Logging
- Winston-based logging
- Structured logging
- Multiple transports
- Error tracking

## Data Flow

### 1. CSV Ingestion Flow

```
CSV File
   │
   ▼
Parse CSV → Validate → Extract Content & Metadata
   │
   ▼
Generate Embeddings (Batch)
   │
   ▼
Upsert to PostgreSQL
   │
   ▼
Index Ready
```

### 2. Query Processing Flow

```
User Query
   │
   ▼
Generate Query Embedding
   │
   ▼
Search PostgreSQL (Top-K)
   │
   ▼
Gather Context
   │
   ├──► Check if Grounding Needed
   │        │
   │        ├── Yes → Web Search
   │        │         │
   │        │         └──► Merge Results
   │        │
   │        └── No → Continue
   │
   ▼
Generate LLM Response
   │
   ▼
Return to User
```

## Scalability Considerations

### Horizontal Scaling
- **Stateless Services**: All services are stateless except PostgreSQL
- **Database**: PostgreSQL can scale with read replicas
- **API Keys**: Multiple instances can share same keys

### Vertical Scaling
- **Batch Processing**: Optimized for large CSV files
- **Async Operations**: Non-blocking operations throughout
- **Connection Pooling**: Managed by libraries

### Performance Optimization
- **Embedding Caching**: Can be added for repeated queries
- **Index Tuning**: PostgreSQL HNSW/index configuration
- **Batch Sizes**: Configurable for optimal performance

## Extension Points

### Adding New Data Sources
1. Create new ingestion service
2. Implement standard interface
3. Integrate with orchestrator

### Adding New Search Strategies
1. Extend PostgreSQL vector manager
2. Implement hybrid search
3. Add ranking logic

### Adding New Grounding Sources
1. Extend grounding service
2. Add new API integration
3. Configure in environment

### Adding New Agent Capabilities
1. Extend orchestrator
2. Add new decision logic
3. Integrate with tools

## Security Considerations

1. **API Key Management**: Environment variables only
2. **Input Validation**: Zod schemas throughout
3. **Error Handling**: No sensitive data in logs
4. **Rate Limiting**: Handled by service libraries
5. **Access Control**: MCP protocol handles auth

## Testing Strategy

1. **Unit Tests**: Each service in isolation
2. **Integration Tests**: Service interactions
3. **E2E Tests**: Full MCP tool workflows
4. **Mock External APIs**: Testing without real calls

## Monitoring & Observability

1. **Structured Logging**: Winston with levels
2. **Error Tracking**: Comprehensive error handling
3. **Metrics**: Can add Prometheus/StatsD
4. **Tracing**: Can add OpenTelemetry

## Deployment

### Production Considerations
- Environment-specific configs
- Health checks
- Graceful shutdown
- Resource limits
- Monitoring dashboards

### Development
- Hot reload with tsx
- Source maps
- Type checking
- Linting

