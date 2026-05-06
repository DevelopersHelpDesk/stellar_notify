const express = require("express");
const { getDb } = require("../../db/database");

const healthRouter = express.Router();
healthRouter.get("/", (req, res) => {
  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "error", message: "Database unavailable" });
  }
});

module.exports = healthRouter;
