const axios = require("axios");

/**
 * Telegram channel
 * Config: { chat_id }
 * Uses TELEGRAM_BOT_TOKEN env variable
 */
async function send(config, payload) {
  if (!config.chat_id) throw new Error("Telegram config missing chat_id");
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");

  const lines = [
    `🔔 *stellar-notify* — \`${payload.event_type}\``,
    "",
  ];

  if (payload.from) lines.push(`*From:* \`${payload.from}\``);
  if (payload.to) lines.push(`*To:* \`${payload.to}\``);
  if (payload.amount) lines.push(`*Amount:* ${payload.amount} ${payload.asset_code || "XLM"}`);
  if (payload.hash || payload.transaction_hash)
    lines.push(`*TX:* \`${payload.hash || payload.transaction_hash}\``);
  if (payload.contract_id) lines.push(`*Contract:* \`${payload.contract_id}\``);
  if (payload.ledger) lines.push(`*Ledger:* ${payload.ledger}`);
  if (payload.created_at || payload.ledger_closed_at)
    lines.push(`*Time:* ${payload.created_at || payload.ledger_closed_at}`);

  const text = lines.join("\n");

  await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
    chat_id: config.chat_id,
    text,
    parse_mode: "Markdown",
  });
}

module.exports = { send };
