const StellarSdk = require("@stellar/stellar-sdk");
const { getDb } = require("../db/database");
const DeliveryService = require("../services/deliveryService");
const logger = require("../utils/logger");

let instance = null;

class StreamManager {
  constructor() {
    this.server = null;
    this.streams = new Map(); // streamKey => closeFunction
    this.running = false;
    instance = this;
  }

  static getInstance() {
    return instance;
  }

  async start() {
    const network = process.env.STELLAR_NETWORK || "testnet";
    const horizonUrl =
      process.env.HORIZON_URL ||
      (network === "mainnet"
        ? "https://horizon.stellar.org"
        : "https://horizon-testnet.stellar.org");

    this.server = new StellarSdk.Horizon.Server(horizonUrl);
    this.running = true;
    logger.info(`StreamManager connecting to Horizon at ${horizonUrl}`);

    await this._loadAllSubscriptions();
  }

  async _loadAllSubscriptions() {
    const db = getDb();
    const subs = db
      .prepare("SELECT * FROM subscriptions WHERE active = 1")
      .all();

    for (const sub of subs) {
      this._openStream(sub);
    }

    logger.info(`Loaded ${subs.length} active subscription(s)`);
  }

  _openStream(sub) {
    const filter = JSON.parse(sub.filter);
    const key = `${sub.type}:${sub.id}`;

    if (this.streams.has(key)) {
      this.streams.get(key)(); // close existing
      this.streams.delete(key);
    }

    let closeStream;

    try {
      switch (sub.type) {
        case "payment":
          closeStream = this._streamPayments(sub, filter);
          break;
        case "account_activity":
          closeStream = this._streamAccountActivity(sub, filter);
          break;
        case "transaction":
          closeStream = this._streamTransactions(sub, filter);
          break;
        case "contract_event":
          closeStream = this._streamContractEvents(sub, filter);
          break;
        default:
          logger.warn(`Unknown subscription type: ${sub.type}`);
          return;
      }

      this.streams.set(key, closeStream);
      logger.info(`Opened stream [${key}] for account ${filter.account || filter.contract_id || "*"}`);
    } catch (err) {
      logger.error(`Failed to open stream [${key}]`, { error: err.message });
    }
  }

  _streamPayments(sub, filter) {
    const cursor = this._getCursor(`payments:${filter.account}`);
    const builder = this.server.payments().cursor(cursor || "now");

    if (filter.account) builder.forAccount(filter.account);

    const close = builder.stream({
      onmessage: (payment) => {
        this._saveCursor(`payments:${filter.account}`, payment.paging_token);

        // Filter by asset if specified
        if (filter.asset_code && payment.asset_code !== filter.asset_code) return;
        if (filter.min_amount && Number(payment.amount) < Number(filter.min_amount)) return;

        DeliveryService.queue(sub, {
          event_type: "payment",
          id: payment.id,
          paging_token: payment.paging_token,
          from: payment.from,
          to: payment.to,
          amount: payment.amount,
          asset_type: payment.asset_type,
          asset_code: payment.asset_code,
          asset_issuer: payment.asset_issuer,
          transaction_hash: payment.transaction_hash,
          created_at: payment.created_at,
        });
      },
      onerror: (err) => {
        logger.error(`Payment stream error [${sub.id}]`, { error: err?.message });
      },
    });

    return close;
  }

  _streamAccountActivity(sub, filter) {
    if (!filter.account) {
      logger.warn(`account_activity subscription ${sub.id} has no account filter`);
      return () => {};
    }

    const cursor = this._getCursor(`activity:${filter.account}`);

    const close = this.server
      .transactions()
      .forAccount(filter.account)
      .cursor(cursor || "now")
      .stream({
        onmessage: (tx) => {
          this._saveCursor(`activity:${filter.account}`, tx.paging_token);

          DeliveryService.queue(sub, {
            event_type: "account_activity",
            id: tx.id,
            paging_token: tx.paging_token,
            hash: tx.hash,
            account: filter.account,
            ledger: tx.ledger,
            created_at: tx.created_at,
            operation_count: tx.operation_count,
            fee_charged: tx.fee_charged,
            memo_type: tx.memo_type,
            memo: tx.memo,
          });
        },
        onerror: (err) => {
          logger.error(`Account activity stream error [${sub.id}]`, { error: err?.message });
        },
      });

    return close;
  }

  _streamTransactions(sub, filter) {
    const cursor = this._getCursor("transactions");

    const builder = this.server.transactions().cursor(cursor || "now");
    if (filter.account) builder.forAccount(filter.account);

    const close = builder.stream({
      onmessage: (tx) => {
        this._saveCursor("transactions", tx.paging_token);

        DeliveryService.queue(sub, {
          event_type: "transaction",
          id: tx.id,
          hash: tx.hash,
          ledger: tx.ledger,
          created_at: tx.created_at,
          fee_charged: tx.fee_charged,
          operation_count: tx.operation_count,
        });
      },
      onerror: (err) => {
        logger.error(`Transaction stream error [${sub.id}]`, { error: err?.message });
      },
    });

    return close;
  }

  _streamContractEvents(sub, filter) {
    // Soroban events via Horizon /accounts/{contract}/operations or RPC
    // Polling-based fallback since Horizon SSE for Soroban events is limited
    if (!filter.contract_id) {
      logger.warn(`contract_event subscription ${sub.id} missing contract_id`);
      return () => {};
    }

    logger.info(
      `Contract event streaming for ${filter.contract_id} — using polling mode (RPC)`
    );

    const intervalMs = filter.poll_interval_ms || 5000;
    let lastLedger = 0;

    const poll = async () => {
      try {
        const rpcUrl =
          process.env.SOROBAN_RPC_URL ||
          (process.env.STELLAR_NETWORK === "mainnet"
            ? "https://soroban-rpc.stellar.org"
            : "https://soroban-testnet.stellar.org");

        const response = await fetch(rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "getEvents",
            params: {
              startLedger: lastLedger || undefined,
              filters: [
                {
                  type: "contract",
                  contractIds: [filter.contract_id],
                  topics: filter.topics || [],
                },
              ],
              pagination: { limit: 100 },
            },
          }),
        });

        const data = await response.json();
        const events = data?.result?.events || [];

        for (const evt of events) {
          if (evt.ledger > lastLedger) lastLedger = evt.ledger;

          DeliveryService.queue(sub, {
            event_type: "contract_event",
            contract_id: filter.contract_id,
            ledger: evt.ledger,
            ledger_closed_at: evt.ledgerClosedAt,
            id: evt.id,
            tx_hash: evt.txHash,
            topics: evt.topic,
            value: evt.value,
          });
        }
      } catch (err) {
        logger.error(`Contract event poll error [${sub.id}]`, { error: err?.message });
      }
    };

    const timer = setInterval(poll, intervalMs);
    return () => clearInterval(timer);
  }

  reloadSubscription(id) {
    const db = getDb();
    const sub = db.prepare("SELECT * FROM subscriptions WHERE id = ?").get(id);
    if (!sub || !sub.active) {
      this.removeSubscription(id);
      return;
    }
    this._openStream(sub);
  }

  removeSubscription(id) {
    for (const [key, close] of this.streams.entries()) {
      if (key.endsWith(`:${id}`)) {
        close();
        this.streams.delete(key);
        logger.info(`Removed stream [${key}]`);
      }
    }
  }

  async stop() {
    this.running = false;
    for (const [key, close] of this.streams.entries()) {
      close();
      logger.info(`Closed stream [${key}]`);
    }
    this.streams.clear();
  }

  _getCursor(key) {
    const db = getDb();
    const row = db.prepare("SELECT cursor FROM stream_cursors WHERE id = ?").get(key);
    return row?.cursor || null;
  }

  _saveCursor(key, cursor) {
    const db = getDb();
    db.prepare(
      `INSERT INTO stream_cursors (id, cursor, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(id) DO UPDATE SET cursor = excluded.cursor, updated_at = excluded.updated_at`
    ).run(key, cursor);
  }
}

module.exports = StreamManager;
