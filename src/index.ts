import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { loadConfig } from "./utils/config.js";
import { logger } from "./utils/logger.js";
import { CSVIngestionService } from "./services/csvIngestion.js";
import { PostgresVectorManager } from "./services/postgresVectorManager.js";
import { EmbeddingService } from "./services/embeddingService.js";
import { GroundingService } from "./services/groundingService.js";
import { AgentOrchestrator } from "./agents/orchestrator.js";
import { LLMService } from "./services/llmService.js";

class CSVEmbeddingsMCPServer {
  private server: Server;
  private csvIngestion: CSVIngestionService;
  private vectorManager: PostgresVectorManager;
  private embeddingService: EmbeddingService;
  private groundingService: GroundingService;
  private llmService: LLMService;
  private orchestrator: AgentOrchestrator;

  constructor() {
    // Load configuration
    const config = loadConfig();

    // Initialize services
    this.csvIngestion = new CSVIngestionService();
    this.vectorManager = new PostgresVectorManager(
      config.postgres,
      config.embedding.dimensions
    );
    this.embeddingService = new EmbeddingService(config);
    this.groundingService = new GroundingService(config.grounding);
    this.llmService = new LLMService(config);

    // Initialize agent orchestrator
    this.orchestrator = new AgentOrchestrator(
      {
        vectorDb: this.vectorManager,
        groundingClient: this.groundingService,
        embeddingClient: this.embeddingService,
      },
      this.llmService
    );

    // Initialize MCP server
    this.server = new Server(
      {
        name: "csv-embeddings-mcp",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: "ingest_csv",
            description: "Ingest a CSV file and create embeddings in PostgreSQL",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to the CSV file to ingest",
                },
              },
              required: ["filePath"],
            },
          },
          {
            name: "search",
            description: "Search the knowledge base using semantic search",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search query",
                },
                topK: {
                  type: "number",
                  description: "Number of results to return (default: 5)",
                  default: 5,
                },
              },
              required: ["query"],
            },
          },
          {
            name: "chat",
            description: "Chat with the knowledge base, getting context-aware responses with optional grounding",
            inputSchema: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  description: "User message",
                },
              },
              required: ["message"],
            },
          },
          {
            name: "delete_all",
            description: "Delete all vectors from the PostgreSQL database",
            inputSchema: {
              type: "object",
              properties: {},
            },
          },
          {
            name: "get_stats",
            description: "Get statistics about the PostgreSQL database",
            inputSchema: {
              type: "object",
              properties: {},
            },
          },
        ],
      };
    });

    // List resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: [
          {
            uri: "postgres://stats",
            name: "PostgreSQL Statistics",
            description: "Statistics about the PostgreSQL database",
            mimeType: "application/json",
          },
        ],
      };
    });

    // Read resource
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      if (request.params.uri === "postgres://stats") {
        const stats = await this.vectorManager.getStats();
        return {
          contents: [
            {
              uri: request.params.uri,
              mimeType: "application/json",
              text: JSON.stringify(stats, null, 2),
            },
          ],
        };
      }
      throw new Error(`Unknown resource: ${request.params.uri}`);
    });

    // Call tool
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "ingest_csv": {
            const filePath = args?.filePath as string;
            if (!filePath) {
              throw new Error("filePath is required");
            }

            // Validate file
            const isValid = await this.csvIngestion.validateCSV(filePath);
            if (!isValid) {
              throw new Error("Invalid CSV file");
            }

            // Parse CSV
            const records = await this.csvIngestion.parseCSV(filePath);

            // Ingest into PostgreSQL
            await this.orchestrator.ingestCSV(records);

            return {
              content: [
                {
                  type: "text",
                  text: `Successfully ingested ${records.length} records from ${filePath}`,
                },
              ],
            };
          }

          case "search": {
            const query = args?.query as string;
            const topK = (args?.topK as number) || 5;

            if (!query) {
              throw new Error("query is required");
            }

            // Generate query embedding
            const queryEmbedding = await this.embeddingService.generateEmbedding(query);

            // Search in PostgreSQL
            const results = await this.vectorManager.search(queryEmbedding, topK);

            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(results, null, 2),
                },
              ],
            };
          }

          case "chat": {
            const message = args?.message as string;
            if (!message) {
              throw new Error("message is required");
            }

            // Process through agent orchestrator
            const response = await this.orchestrator.processQuery(message);

            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(response, null, 2),
                },
              ],
            };
          }

          case "delete_all": {
            await this.vectorManager.deleteAll();
            return {
              content: [
                {
                  type: "text",
                  text: "Successfully deleted all vectors from PostgreSQL",
                },
              ],
            };
          }

          case "get_stats": {
            const stats = await this.vectorManager.getStats();
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(stats, null, 2),
                },
              ],
            };
          }

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        logger.error(`Tool ${name} failed`, { error });
        return {
          content: [
            {
              type: "text",
              text: `Error: ${(error as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async run(): Promise<void> {
    try {
      // Initialize PostgreSQL
      await this.vectorManager.initialize();

      // Create transport
      const transport = new StdioServerTransport();
      await this.server.connect(transport);

      logger.info("CSV Embeddings MCP Server started successfully");
    } catch (error) {
      logger.error("Failed to start server", { error });
      process.exit(1);
    }
  }
}

// Start the server
const server = new CSVEmbeddingsMCPServer();
server.run().catch((error) => {
  logger.error("Unhandled error", { error });
  process.exit(1);
});

