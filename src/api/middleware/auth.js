const crypto = require("crypto");

/**
 * Very lightweight API-key authentication.
 * Keys are stored hashed in the DB. Pass via  Authorization: Bearer <key>
 */
function requireApiKey(req, res, next) {
  const header = req.headers["authorization"] || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }

  const { getDb } = require("../db/database");
  const db = getDb();
  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const row = db.prepare("SELECT id FROM api_keys WHERE key_hash = ? AND revoked = 0").get(hashed);

  if (!row) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  req.apiKeyId = row.id;
  next();
}

module.exports = { requireApiKey };
