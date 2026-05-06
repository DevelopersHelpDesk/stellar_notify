const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../../db/database");
const { requireApiKey } = require("../middleware/auth");
const StreamManager = require("../../workers/streamManager");

const router = express.Router();
router.use(requireApiKey);

// GET /api/subscriptions — list all subscriptions for this API key
router.get("/", (req, res) => {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM subscriptions WHERE api_key_id = ? ORDER BY created_at DESC")
    .all(req.apiKeyId);
  res.json(rows.map(deserialize));
});

// POST /api/subscriptions — create a new subscription
router.post("/", (req, res) => {
  const { type, filter, channel, channel_config, label } = req.body;

  if (!type || !filter || !channel || !channel_config) {
    return res.status(400).json({ error: "type, filter, channel, channel_config are required" });
  }

  const VALID_TYPES = ["payment", "account_activity", "contract_event", "transaction"];
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: `type must be one of ${VALID_TYPES.join(", ")}` });
  }

  const VALID_CHANNELS = ["webhook", "email", "telegram"];
  if (!VALID_CHANNELS.includes(channel)) {
    return res.status(400).json({ error: `channel must be one of ${VALID_CHANNELS.join(", ")}` });
  }

  const id = uuidv4();
  const db = getDb();
  db.prepare(
    `INSERT INTO subscriptions (id, api_key_id, type, filter, channel, channel_config, label, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))`
  ).run(id, req.apiKeyId, type, JSON.stringify(filter), channel, JSON.stringify(channel_config), label || "");

  // Hot-reload the stream manager
  StreamManager.getInstance()?.reloadSubscription(id);

  const row = db.prepare("SELECT * FROM subscriptions WHERE id = ?").get(id);
  res.status(201).json(deserialize(row));
});

// GET /api/subscriptions/:id
router.get("/:id", (req, res) => {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM subscriptions WHERE id = ? AND api_key_id = ?")
    .get(req.params.id, req.apiKeyId);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(deserialize(row));
});

// PATCH /api/subscriptions/:id — update or toggle active
router.patch("/:id", (req, res) => {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM subscriptions WHERE id = ? AND api_key_id = ?")
    .get(req.params.id, req.apiKeyId);
  if (!row) return res.status(404).json({ error: "Not found" });

  const updates = {};
  if (req.body.active !== undefined) updates.active = req.body.active ? 1 : 0;
  if (req.body.label !== undefined) updates.label = req.body.label;
  if (req.body.channel_config !== undefined)
    updates.channel_config = JSON.stringify(req.body.channel_config);

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  const sets = Object.keys(updates)
    .map((k) => `${k} = ?`)
    .join(", ");
  db.prepare(`UPDATE subscriptions SET ${sets} WHERE id = ?`).run(
    ...Object.values(updates),
    req.params.id
  );

  StreamManager.getInstance()?.reloadSubscription(req.params.id);

  const updated = db.prepare("SELECT * FROM subscriptions WHERE id = ?").get(req.params.id);
  res.json(deserialize(updated));
});

// DELETE /api/subscriptions/:id
router.delete("/:id", (req, res) => {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM subscriptions WHERE id = ? AND api_key_id = ?")
    .get(req.params.id, req.apiKeyId);
  if (!row) return res.status(404).json({ error: "Not found" });

  db.prepare("DELETE FROM subscriptions WHERE id = ?").run(req.params.id);
  StreamManager.getInstance()?.removeSubscription(req.params.id);
  res.status(204).end();
});

function deserialize(row) {
  return {
    ...row,
    filter: JSON.parse(row.filter),
    channel_config: JSON.parse(row.channel_config),
    active: Boolean(row.active),
  };
}

module.exports = router;
