const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../db/database");
const WebhookChannel = require("./channels/webhook");
const EmailChannel = require("./channels/email");
const TelegramChannel = require("./channels/telegram");
const logger = require("../utils/logger");

const MAX_RETRIES = Number(process.env.WEBHOOK_MAX_RETRIES) || 5;
const BASE_DELAY_MS = Number(process.env.WEBHOOK_RETRY_BASE_MS) || 1000;

class DeliveryService {
  static queue(subscription, payload) {
    const db = getDb();
    const id = uuidv4();

    db.prepare(
      `INSERT INTO deliveries (id, subscription_id, event_type, payload, status, attempts, created_at)
       VALUES (?, ?, ?, ?, 'pending', 0, datetime('now'))`
    ).run(id, subscription.id, payload.event_type, JSON.stringify(payload));

    // Dispatch asynchronously — don't block the stream
    setImmediate(() => DeliveryService.dispatch(id));
  }

  static async dispatch(deliveryId) {
    const db = getDb();
    const delivery = db.prepare("SELECT * FROM deliveries WHERE id = ?").get(deliveryId);
    if (!delivery || delivery.status === "delivered") return;

    const sub = db
      .prepare("SELECT * FROM subscriptions WHERE id = ?")
      .get(delivery.subscription_id);
    if (!sub || !sub.active) return;

    const channelConfig = JSON.parse(sub.channel_config);
    const payload = JSON.parse(delivery.payload);

    let attempt = delivery.attempts;

    while (attempt < MAX_RETRIES) {
      attempt++;
      try {
        await DeliveryService._send(sub.channel, channelConfig, payload);

        db.prepare(
          "UPDATE deliveries SET status = 'delivered', attempts = ?, delivered_at = datetime('now') WHERE id = ?"
        ).run(attempt, deliveryId);

        logger.info(`Delivered [${sub.channel}] delivery ${deliveryId} on attempt ${attempt}`);
        return;
      } catch (err) {
        logger.warn(`Delivery attempt ${attempt} failed for ${deliveryId}: ${err.message}`);

        db.prepare(
          "UPDATE deliveries SET attempts = ?, last_error = ? WHERE id = ?"
        ).run(attempt, err.message, deliveryId);

        if (attempt < MAX_RETRIES) {
          const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1); // exponential back-off
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    // All retries exhausted
    db.prepare("UPDATE deliveries SET status = 'failed' WHERE id = ?").run(deliveryId);
    logger.error(`Delivery ${deliveryId} permanently failed after ${MAX_RETRIES} attempts`);
  }

  static async _send(channel, config, payload) {
    switch (channel) {
      case "webhook":
        return WebhookChannel.send(config, payload);
      case "email":
        return EmailChannel.send(config, payload);
      case "telegram":
        return TelegramChannel.send(config, payload);
      default:
        throw new Error(`Unknown channel: ${channel}`);
    }
  }
}

module.exports = DeliveryService;
