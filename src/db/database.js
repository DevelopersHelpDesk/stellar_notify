const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const logger = require("../utils/logger");

let db;

function getDb() {
  if (!db) throw new Error("Database not initialised — call initDb() first");
  return db;
}

async function initDb() {
  const dbPath = process.env.DB_PATH || "./data/stellar-notify.db";
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  runMigrations(db);
  return db;
}

function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id          TEXT PRIMARY KEY,
      key_hash    TEXT NOT NULL UNIQUE,
      label       TEXT DEFAULT '',
      revoked     INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id             TEXT PRIMARY KEY,
      api_key_id     TEXT NOT NULL REFERENCES api_keys(id),
      type           TEXT NOT NULL,
      filter         TEXT NOT NULL,   -- JSON
      channel        TEXT NOT NULL,
      channel_config TEXT NOT NULL,   -- JSON
      label          TEXT DEFAULT '',
      active         INTEGER NOT NULL DEFAULT 1,
      created_at     TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_subscriptions_active
      ON subscriptions(active);

    CREATE TABLE IF NOT EXISTS deliveries (
      id              TEXT PRIMARY KEY,
      subscription_id TEXT NOT NULL REFERENCES subscriptions(id),
      event_type      TEXT NOT NULL,
      payload         TEXT NOT NULL,  -- JSON
      status          TEXT NOT NULL DEFAULT 'pending', -- pending|delivered|failed
      attempts        INTEGER NOT NULL DEFAULT 0,
      last_error      TEXT,
      created_at      TEXT NOT NULL,
      delivered_at    TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_deliveries_status
      ON deliveries(status);

    CREATE INDEX IF NOT EXISTS idx_deliveries_sub
      ON deliveries(subscription_id);

    CREATE TABLE IF NOT EXISTS stream_cursors (
      id          TEXT PRIMARY KEY,   -- e.g. "payments", "transactions"
      cursor      TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );
  `);

  logger.info("DB migrations applied");
}

module.exports = { initDb, getDb };
