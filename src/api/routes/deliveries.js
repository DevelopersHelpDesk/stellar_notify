const express = require("express");
const { getDb } = require("../../db/database");
const { requireApiKey } = require("../middleware/auth");

const router = express.Router();
router.use(requireApiKey);

// GET /api/deliveries?subscription_id=&status=&limit=50
router.get("/", (req, res) => {
  const db = getDb();
  const { subscription_id, status, limit = 50 } = req.query;
  const cap = Math.min(Number(limit), 200);

  let query = `
    SELECT d.* FROM deliveries d
    JOIN subscriptions s ON s.id = d.subscription_id
    WHERE s.api_key_id = ?`;
  const params = [req.apiKeyId];

  if (subscription_id) {
    query += " AND d.subscription_id = ?";
    params.push(subscription_id);
  }
  if (status) {
    query += " AND d.status = ?";
    params.push(status);
  }

  query += " ORDER BY d.created_at DESC LIMIT ?";
  params.push(cap);

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

// POST /api/deliveries/:id/retry — manually retry a failed delivery
router.post("/:id/retry", async (req, res) => {
  const db = getDb();
  const delivery = db
    .prepare(
      `SELECT d.* FROM deliveries d
       JOIN subscriptions s ON s.id = d.subscription_id
       WHERE d.id = ? AND s.api_key_id = ?`
    )
    .get(req.params.id, req.apiKeyId);

  if (!delivery) return res.status(404).json({ error: "Not found" });
  if (delivery.status !== "failed") {
    return res.status(400).json({ error: "Only failed deliveries can be retried" });
  }

  // Re-queue
  db.prepare("UPDATE deliveries SET status = 'pending', attempts = 0 WHERE id = ?").run(
    delivery.id
  );
  res.json({ message: "Queued for retry" });
});

module.exports = router;
