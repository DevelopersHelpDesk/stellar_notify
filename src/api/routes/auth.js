const express = require("express");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../../db/database");

const router = express.Router();

// POST /api/auth/keys — issue a new API key (protected by admin password)
router.post("/keys", (req, res) => {
  const { admin_password, label } = req.body;
  if (!admin_password || admin_password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin password" });
  }

  const rawKey = `snk_${uuidv4().replace(/-/g, "")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const id = uuidv4();

  const db = getDb();
  db.prepare(
    "INSERT INTO api_keys (id, key_hash, label, revoked, created_at) VALUES (?, ?, ?, 0, datetime('now'))"
  ).run(id, keyHash, label || "");

  // Return the raw key only once — never stored in plain text
  res.status(201).json({ id, key: rawKey, label: label || "", note: "Store this key — it won't be shown again." });
});

// DELETE /api/auth/keys/:id — revoke a key
router.delete("/keys/:id", (req, res) => {
  const { admin_password } = req.body;
  if (!admin_password || admin_password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin password" });
  }
  const db = getDb();
  db.prepare("UPDATE api_keys SET revoked = 1 WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

module.exports = router;
