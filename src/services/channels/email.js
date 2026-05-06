const nodemailer = require("nodemailer");

let _transport = null;

function getTransport() {
  if (_transport) return _transport;
  _transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return _transport;
}

/**
 * Email channel
 * Config: { to, subject_prefix? }
 */
async function send(config, payload) {
  if (!config.to) throw new Error("Email config missing 'to' address");

  const subject = `[stellar-notify] ${config.subject_prefix || ""} ${payload.event_type} event`;
  const text = JSON.stringify(payload, null, 2);
  const html = `
    <h2 style="font-family:monospace">🔔 Stellar Event: <code>${payload.event_type}</code></h2>
    <pre style="background:#f4f4f4;padding:1rem;border-radius:4px;font-size:13px">${text}</pre>
    <p style="color:#888;font-size:12px">Sent by stellar-notify &mdash; <a href="https://github.com/stellar-notify">GitHub</a></p>
  `;

  await getTransport().sendMail({
    from: process.env.SMTP_FROM || "stellar-notify@localhost",
    to: config.to,
    subject,
    text,
    html,
  });
}

module.exports = { send };
