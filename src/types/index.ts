import { z } from "zod";

// CSV Record Schema
export const CSVRecordSchema = z.object({
  id: z.string().optional(),
  content: z.string(),
  metadata: z.record(z.unknown()).optional(),
});

export type CSVRecord = z.infer<typeof CSVRecordSchema>;

// Search Result Schema
export const SearchResultSchema = z.object({
  id: z.string(),
  content: z.string(),
  score: z.number(),
  metadata: z.record(z.unknown()).optional(),
});

export type SearchResult = z.infer<typeof SearchResultSchema>;

// Chat Response Schema
export const ChatResponseSchema = z.object({
  message: z.string(),
  sources: z.array(SearchResultSchema),
  grounding: z
    .object({
      searchQuery: z.string(),
      results: z.array(z.object({ title: z.string(), snippet: z.string(), url: z.string() })),
    })
    .optional(),
});

export type ChatResponse = z.infer<typeof ChatResponseSchema>;

// Configuration Schema
export const ConfigSchema = z.object({
  postgres: z.object({
    host: z.string(),
    port: z.number(),
    database: z.string(),
    user: z.string(),
    password: z.string(),
    tableName: z.string(),
    rawTableName: z.string(),
  }),
  openai: z.object({
    apiKey: z.string(),
  }),
  grounding: z.object({
    enabled: z.boolean(),
    apiKey: z.string().optional(),
  }),
  embedding: z.object({
    model: z.string(),
    dimensions: z.number(),
  }),
});

export type Config = z.infer<typeof ConfigSchema>;

// Agent State
export interface AgentState {
  query: string;
  context: SearchResult[];
  needsGrounding: boolean;
  response: string;
}

// Agent Context
export interface AgentContext {
  vectorDb: any; // PostgreSQL vector DB instance
  groundingClient: any; // Grounding client
  embeddingClient: any; // OpenAI client
}

