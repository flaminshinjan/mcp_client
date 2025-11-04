import { Pool } from "pg";
import { CSVRecord, SearchResult } from "../types/index.js";
import { logger } from "../utils/logger.js";
import type { Config } from "../types/index.js";

export class PostgresVectorManager {
  private pool: Pool;
  private tableName: string;
  private dimensions: number;

  constructor(config: Config["postgres"], dimensions: number) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.tableName = config.tableName;
    this.dimensions = dimensions;

    // Handle pool errors
    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle client', { error: err });
    });
  }

  /**
   * Initialize the PostgreSQL table with pgvector extension
   */
  async initialize(): Promise<void> {
    try {
      logger.info(`Initializing PostgreSQL vector table: ${this.tableName}`);
      
      const client = await this.pool.connect();
      
      try {
        // Enable pgvector extension
        await client.query('CREATE EXTENSION IF NOT EXISTS vector');
        logger.info("pgvector extension enabled");

        // Check if table exists
        const tableCheck = await client.query(
          `SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          )`,
          [this.tableName]
        );

        if (!tableCheck.rows[0].exists) {
          logger.info(`Creating table: ${this.tableName}`);
          
          // Create table with vector column
          await client.query(`
            CREATE TABLE ${this.tableName} (
              id VARCHAR(255) PRIMARY KEY,
              content TEXT NOT NULL,
              embedding vector(${this.dimensions}),
              metadata JSONB,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
          `);

          // Create HNSW index for vector similarity search (more efficient than IVFFlat)
          await client.query(`
            CREATE INDEX ON ${this.tableName} 
            USING hnsw (embedding vector_cosine_ops)
          `);

          logger.info("Table created successfully with vector index");
        } else {
          logger.info("Table already exists");
        }
      } finally {
        client.release();
      }

      logger.info(`PostgreSQL vector table ready: ${this.tableName}`);
    } catch (error) {
      logger.error("Failed to initialize PostgreSQL", { error });
      throw new Error(`PostgreSQL initialization failed: ${(error as Error).message}`);
    }
  }

  /**
   * Upsert embeddings to PostgreSQL
   */
  async upsertEmbeddings(
    embeddings: number[][],
    records: CSVRecord[]
  ): Promise<void> {
    try {
      logger.info(`Upserting ${records.length} embeddings to PostgreSQL`);
      
      const client = await this.pool.connect();

      try {
        // Use a transaction for better performance
        await client.query('BEGIN');

        // Prepare batch insert/update
        for (let i = 0; i < records.length; i++) {
          const record = records[i];
          const embedding = embeddings[i];
          const id = record.id || `record-${i}`;

          // Use INSERT ... ON CONFLICT for upsert
          await client.query(
            `INSERT INTO ${this.tableName} (id, content, embedding, metadata)
             VALUES ($1, $2, $3::vector, $4::jsonb)
             ON CONFLICT (id) 
             DO UPDATE SET 
               content = EXCLUDED.content,
               embedding = EXCLUDED.embedding,
               metadata = EXCLUDED.metadata,
               created_at = CURRENT_TIMESTAMP`,
            [
              id,
              record.content,
              `[${embedding.join(',')}]`,
              JSON.stringify(record.metadata || {}),
            ]
          );
        }

        await client.query('COMMIT');
        logger.info("Successfully upserted all embeddings to PostgreSQL");
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to upsert embeddings to PostgreSQL", { error });
      throw new Error(`Upsert failed: ${(error as Error).message}`);
    }
  }

  /**
   * Search similar vectors in PostgreSQL using cosine similarity
   */
  async search(
    queryEmbedding: number[],
    topK: number = 5
  ): Promise<SearchResult[]> {
    try {
      logger.info(`Searching PostgreSQL with topK=${topK}`);
      
      const client = await this.pool.connect();

      try {
        const queryEmbeddingStr = `[${queryEmbedding.join(',')}]`;
        
        const result = await client.query(
          `SELECT id, content, metadata,
           1 - (embedding <=> $1::vector) as similarity
           FROM ${this.tableName}
           ORDER BY embedding <=> $1::vector
           LIMIT $2`,
          [queryEmbeddingStr, topK]
        );

        const searchResults: SearchResult[] = result.rows.map((row) => ({
          id: row.id,
          content: row.content,
          score: row.similarity,
          metadata: row.metadata || {},
        }));

        logger.info(`Found ${searchResults.length} results`);
        return searchResults;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to search PostgreSQL", { error });
      throw new Error(`Search failed: ${(error as Error).message}`);
    }
  }

  /**
   * Delete all vectors (useful for reset)
   */
  async deleteAll(): Promise<void> {
    try {
      logger.info("Deleting all vectors from PostgreSQL");
      const client = await this.pool.connect();

      try {
        await client.query(`DELETE FROM ${this.tableName}`);
        logger.info("Successfully deleted all vectors");
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to delete vectors", { error });
      throw new Error(`Delete failed: ${(error as Error).message}`);
    }
  }

  /**
   * Get table statistics
   */
  async getStats(): Promise<any> {
    try {
      const client = await this.pool.connect();

      try {
        const result = await client.query(
          `SELECT COUNT(*) as total_records FROM ${this.tableName}`
        );

        return {
          totalRecordCount: parseInt(result.rows[0].total_records),
        };
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to get stats", { error });
      throw new Error(`Get stats failed: ${(error as Error).message}`);
    }
  }

  /**
   * Close database connection pool
   */
  async close(): Promise<void> {
    await this.pool.end();
    logger.info("PostgreSQL connection pool closed");
  }
}

