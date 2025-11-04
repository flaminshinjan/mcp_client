import { config } from "dotenv";
import { Config, ConfigSchema } from "../types/index.js";
import { logger } from "./logger.js";

// Load environment variables
config();

export function loadConfig(): Config {
  const rawConfig = {
    postgres: {
      host: process.env.PG_HOST || "localhost",
      port: parseInt(process.env.PG_PORT || "5432"),
      database: process.env.PG_DATABASE || "vector_db",
      user: process.env.PG_USER || "postgres",
      password: process.env.PG_PASSWORD || "",
      tableName: process.env.PG_TABLE_NAME || "embeddings",
      rawTableName: process.env.PG_RAW_TABLE_NAME || "csv_data",
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || "",
    },
    grounding: {
      enabled: process.env.SERPER_API_KEY !== undefined,
      apiKey: process.env.SERPER_API_KEY,
    },
    embedding: {
      model: process.env.EMBEDDING_MODEL || "text-embedding-3-small",
      dimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || "512"),
    },
  };

  const result = ConfigSchema.safeParse(rawConfig);

  if (!result.success) {
    logger.error("Invalid configuration", { errors: result.error.errors });
    throw new Error("Invalid configuration. Please check your environment variables.");
  }

  // Validate required fields
  if (!rawConfig.postgres.password) {
    throw new Error("PG_PASSWORD is required");
  }
  if (!rawConfig.openai.apiKey) {
    throw new Error("OPENAI_API_KEY is required");
  }

  logger.info("Configuration loaded successfully");
  return result.data;
}

