"use client";
import { useState } from "react";

const TYPES = ["payment", "account_activity", "transaction", "contract_event"];
const CHANNELS = ["webhook", "email", "telegram"];

export default function CreateSubscriptionModal({
  apiKey, onClose, onCreated
}: {
  apiKey: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [type, setType] = useState("payment");
  const [channel, setChannel] = useState("webhook");
  const [label, setLabel] = useState("");
  const [account, setAccount] = useState("");
  const [contractId, setContractId] = useState("");
  const [assetCode, setAssetCode] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [emailTo, setEmailTo] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    setLoading(true);

    const filter: Record<string, string> = {};
    if (type !== "contract_event" && account) filter.account = account;
    if (type === "contract_event") filter.contract_id = contractId;
    if (assetCode) filter.asset_code = assetCode;
    if (minAmount) filter.min_amount = minAmount;

    const channel_config: Record<string, string> = {};
    if (channel === "webhook") { channel_config.url = webhookUrl; if (webhookSecret) channel_config.secret = webhookSecret; }
    if (channel === "email") channel_config.to = emailTo;
    if (channel === "telegram") channel_config.chat_id = telegramChatId;

    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type, channel, filter, channel_config, label }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create subscription");
      onCreated();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">New Subscription</h2>
            <button className="text-[var(--text-dim)] hover:text-[var(--text)] text-2xl leading-none" onClick={onClose}>×</button>
          </div>

          <div className="space-y-5">
            <div>
              <label>Label (optional)</label>
              <input placeholder="e.g. My wallet payments" value={label} onChange={e => setLabel(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label>Event Type</label>
                <select value={type} onChange={e => setType(e.target.value)}>
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label>Notification Channel</label>
                <select value={channel} onChange={e => setChannel(e.target.value)}>
                  {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            {/* Filter fields */}
            {type !== "contract_event" && (
              <div>
                <label>Stellar Account Address</label>
                <input placeholder="G… or leave blank for all" value={account} onChange={e => setAccount(e.target.value)} />
              </div>
            )}
            {type === "contract_event" && (
              <div>
                <label>Contract ID</label>
                <input placeholder="C…" value={contractId} onChange={e => setContractId(e.target.value)} />
              </div>
            )}
            {type === "payment" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label>Asset Code (optional)</label>
                  <input placeholder="USDC, XLM…" value={assetCode} onChange={e => setAssetCode(e.target.value)} />
                </div>
                <div>
                  <label>Min Amount (optional)</label>
                  <input placeholder="0.00" type="number" value={minAmount} onChange={e => setMinAmount(e.target.value)} />
                </div>
              </div>
            )}

            {/* Channel config */}
            {channel === "webhook" && (
              <>
                <div>
                  <label>Webhook URL</label>
                  <input placeholder="https://…" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} />
                </div>
                <div>
                  <label>HMAC Secret (optional)</label>
                  <input placeholder="Signing secret" value={webhookSecret} onChange={e => setWebhookSecret(e.target.value)} />
                </div>
              </>
            )}
            {channel === "email" && (
              <div>
                <label>Email Address</label>
                <input placeholder="you@example.com" value={emailTo} onChange={e => setEmailTo(e.target.value)} />
              </div>
            )}
            {channel === "telegram" && (
              <div>
                <label>Telegram Chat ID</label>
                <input placeholder="-100123456789" value={telegramChatId} onChange={e => setTelegramChatId(e.target.value)} />
              </div>
            )}

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <div className="flex gap-3 pt-2">
              <button className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
              <button className="btn-primary flex-1" onClick={submit} disabled={loading}>
                {loading ? "Creating…" : "Create Subscription"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
