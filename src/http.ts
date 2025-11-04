import { HTTPServer } from "./httpServer.js";
import { logger } from "./utils/logger.js";

const server = new HTTPServer();
const port = parseInt(process.env.PORT || "3030");

server.start(port).catch((error) => {
  logger.error("Failed to start HTTP server", { error });
  process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, shutting down gracefully");
  await server.stop();
  process.exit(0);
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received, shutting down gracefully");
  await server.stop();
  process.exit(0);
});

