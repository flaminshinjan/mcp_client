import OpenAI from "openai";
import { Config } from "../types/index.js";
import { logger } from "../utils/logger.js";

export class EmbeddingService {
  private client: OpenAI;
  private model: string;
  private dimensions?: number;

  constructor(config: Config) {
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
    this.model = config.embedding.model;
    this.dimensions = config.embedding.dimensions;
  }

  /**
   * Generate embeddings for a single text
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      logger.debug(`Generating embedding for text: ${text.substring(0, 50)}...`);
      
      const params: any = {
        model: this.model,
        input: text,
      };

      // Add dimensions parameter for text-embedding-3 models if specified
      if (this.dimensions) {
        params.dimensions = this.dimensions;
      }

      const response = await this.client.embeddings.create(params);

      return response.data[0].embedding;
    } catch (error) {
      logger.error("Failed to generate embedding", { error });
      throw new Error(`Embedding generation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generate embeddings for multiple texts in batch
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      logger.info(`Generating embeddings for ${texts.length} texts`);
      
      // OpenAI allows up to 2048 inputs per request
      const batchSize = 2048;
      const embeddings: number[][] = [];

      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        
        const params: any = {
          model: this.model,
          input: batch,
        };

        // Add dimensions parameter for text-embedding-3 models if specified
        if (this.dimensions) {
          params.dimensions = this.dimensions;
        }

        const response = await this.client.embeddings.create(params);

        embeddings.push(...response.data.map((item) => item.embedding));
        
        logger.debug(`Generated embeddings for batch ${Math.floor(i / batchSize) + 1}`);
      }

      logger.info("Successfully generated all embeddings");
      return embeddings;
    } catch (error) {
      logger.error("Failed to generate embeddings", { error });
      throw new Error(`Embedding generation failed: ${(error as Error).message}`);
    }
  }
}

