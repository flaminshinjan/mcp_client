import { SearchResult } from "../types/index.js";
import { logger } from "../utils/logger.js";

export class SearchAgent {
  private vectorDb: any;
  private embeddingClient: any;

  constructor(vectorDb: any, embeddingClient: any) {
    this.vectorDb = vectorDb;
    this.embeddingClient = embeddingClient;
  }

  /**
   * Search the knowledge base using semantic search
   */
  async search(query: string, topK: number = 5): Promise<SearchResult[]> {
    logger.info(`SearchAgent: Searching for "${query}"`);
    
    try {
      // Generate query embedding
      const queryEmbedding = await this.embeddingClient.generateEmbedding(query);
      
      // Search in PostgreSQL
      const results = await this.vectorDb.search(queryEmbedding, topK);
      
      logger.info(`SearchAgent: Found ${results.length} results`);
      return results;
    } catch (error) {
      logger.error("SearchAgent: Search failed", { error });
      throw error;
    }
  }

  /**
   * Get stats about the knowledge base
   */
  async getStats(): Promise<{ totalRecords: number }> {
    try {
      const stats = await this.vectorDb.getStats();
      return stats;
    } catch (error) {
      logger.error("SearchAgent: Failed to get stats", { error });
      throw error;
    }
  }
}

