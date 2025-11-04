import http from "http";
import { loadConfig } from "./utils/config.js";
import { logger } from "./utils/logger.js";
import { CSVIngestionService } from "./services/csvIngestion.js";
import { PostgresVectorManager } from "./services/postgresVectorManager.js";
import { CSVTableManager } from "./services/csvTableManager.js";
import { EmbeddingService } from "./services/embeddingService.js";
import { GroundingService } from "./services/groundingService.js";
import { AgentOrchestrator } from "./agents/orchestrator.js";
import { LLMService } from "./services/llmService.js";

class HTTPServer {
  private server: http.Server;
  private csvIngestion: CSVIngestionService;
  private vectorManager: PostgresVectorManager;
  private csvTableManager: CSVTableManager;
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
    this.csvTableManager = new CSVTableManager(
      {
        host: config.postgres.host,
        port: config.postgres.port,
        database: config.postgres.database,
        user: config.postgres.user,
        password: config.postgres.password,
      },
      config.postgres.rawTableName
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

    // Initialize HTTP server
    this.server = http.createServer(this.handleRequest.bind(this));
  }

  private async handleRequest(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    // Enable CORS
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(200);
      res.end();
      return;
    }

    // Parse URL
    const url = new URL(req.url || "/", `http://${req.headers.host}`);

    try {
      if (url.pathname === "/api/chat" && req.method === "POST") {
        await this.handleChat(req, res);
      } else if (url.pathname === "/api/ingest" && req.method === "POST") {
        await this.handleIngest(req, res);
      } else if (url.pathname === "/api/search" && req.method === "POST") {
        await this.handleSearch(req, res);
      } else if (url.pathname === "/api/stats" && req.method === "GET") {
        await this.handleStats(req, res);
      } else if (url.pathname === "/health" && req.method === "GET") {
        this.handleHealth(req, res);
      } else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Not found" }));
      }
    } catch (error) {
      logger.error("Request handling error", { error });
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Internal server error" }));
    }
  }

  private async handleChat(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const body = await this.readBody(req);
    const { message } = JSON.parse(body);

    if (!message) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Message is required" }));
      return;
    }

    const response = await this.orchestrator.processQuery(message);

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(response));
  }

  private async handleIngest(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const body = await this.readBody(req);
    const { filePath } = JSON.parse(body);

    if (!filePath) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "filePath is required" }));
      return;
    }

    // Validate file
    const isValid = await this.csvIngestion.validateCSV(filePath);
    if (!isValid) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid CSV file" }));
      return;
    }

    // Parse CSV for raw data insertion
    const { headers, records: rawRecords } = await this.csvIngestion.parseCSVRaw(filePath);

    // Store raw data in PostgreSQL table
    await this.csvTableManager.initialize(headers);
    await this.csvTableManager.insertRecords(rawRecords);

    // Parse CSV for embeddings
    const records = await this.csvIngestion.parseCSV(filePath);

    // Create embeddings and store in vector DB
    await this.orchestrator.ingestCSV(records);

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        message: `Successfully ingested ${records.length} records`,
      })
    );
  }

  private async handleSearch(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const body = await this.readBody(req);
    const { query, topK = 5 } = JSON.parse(body);

    if (!query) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "query is required" }));
      return;
    }

    const queryEmbedding = await this.embeddingService.generateEmbedding(query);
    const results = await this.vectorManager.search(queryEmbedding, topK);

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ results }));
  }

  private async handleStats(
    _req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const stats = await this.vectorManager.getStats();

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(stats));
  }

  private handleHealth(
    _req: http.IncomingMessage,
    res: http.ServerResponse
  ): void {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
  }

  private readBody(req: http.IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });
      req.on("end", () => {
        resolve(body);
      });
      req.on("error", (err) => {
        reject(err);
      });
    });
  }

  async initialize(): Promise<void> {
    await this.vectorManager.initialize();
    logger.info("Services initialized successfully");
  }

  async start(port: number = 3030): Promise<void> {
    await this.initialize();
    this.server.listen(port, () => {
      logger.info(`HTTP server listening on port ${port}`);
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.server.close(() => {
        logger.info("HTTP server stopped");
        resolve();
      });
    });
  }
}

export { HTTPServer };

