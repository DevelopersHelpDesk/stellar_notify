const axios = require("axios");
const crypto = require("crypto");

/**
 * Webhook channel — HTTP POST with HMAC-SHA256 signature header
 * Config: { url, secret? }
 */
async function send(config, payload) {
  if (!config.url) throw new Error("Webhook config missing url");

  const body = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json",
    "X-StellarNotify-Event": payload.event_type,
    "X-StellarNotify-Timestamp": Date.now().toString(),
  };

  if (config.secret) {
    const sig = crypto
      .createHmac("sha256", config.secret)
      .update(body)
      .digest("hex");
    headers["X-StellarNotify-Signature"] = `sha256=${sig}`;
  }

  const response = await axios.post(config.url, payload, {
    headers,
    timeout: 10_000,
    validateStatus: (status) => status >= 200 && status < 300,
  });

  return response.data;
}

module.exports = { send };
