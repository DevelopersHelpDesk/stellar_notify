const logger = require("./logger");

function errorHandler(err, req, res, next) {
  logger.error("Unhandled API error", { error: err.message, stack: err.stack });
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
}

module.exports = { errorHandler };
