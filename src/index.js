require("dotenv").config();
const app = require("./api/app");
const { initDb } = require("./db/database");
const StreamManager = require("./workers/streamManager");
const logger = require("./utils/logger");

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    // 1. Initialise database (runs migrations if needed)
    await initDb();
    logger.info("Database initialised");

    // 2. Start the Stellar stream manager
    const streamManager = new StreamManager();
    await streamManager.start();
    logger.info("Stream manager started");

    // 3. Start HTTP API
    app.listen(PORT, () => {
      logger.info(`stellar-notify API listening on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}, shutting down…`);
      await streamManager.stop();
      process.exit(0);
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    logger.error("Fatal startup error", { error: err.message });
    process.exit(1);
  }
})();
