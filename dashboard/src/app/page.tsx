"use client";
import { useState, useEffect, useCallback } from "react";
import SubscriptionList from "@/components/SubscriptionList";
import CreateSubscriptionModal from "@/components/CreateSubscriptionModal";
import DeliveryLog from "@/components/DeliveryLog";
import StatsBar from "@/components/StatsBar";
import ApiKeySetup from "@/components/ApiKeySetup";

export default function Dashboard() {
  const [apiKey, setApiKey] = useState<string>("");
  const [tab, setTab] = useState<"subscriptions" | "deliveries">("subscriptions");
  const [showCreate, setShowCreate] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Persist API key in sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem("sn_api_key");
    if (stored) setApiKey(stored);
  }, []);

  const handleSetKey = (key: string) => {
    setApiKey(key);
    sessionStorage.setItem("sn_api_key", key);
  };

  const triggerRefresh = useCallback(() => setRefresh((r) => r + 1), []);

  if (!apiKey) {
    return <ApiKeySetup onKeySet={handleSetKey} />;
  }

  return (
    <div className="min-h-screen relative z-10">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-[rgba(4,11,20,0.8)] backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[#040b14] font-bold text-sm">
              SN
            </div>
            <span className="font-mono text-lg font-semibold text-[var(--accent)]">stellar-notify</span>
            <span className="text-[var(--text-dim)] text-sm hidden sm:inline">/ dashboard</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[var(--text-dim)] hidden md:block">
              key: <code>{apiKey.slice(0, 12)}…</code>
            </span>
            <button className="btn-ghost text-sm" onClick={() => { sessionStorage.removeItem("sn_api_key"); setApiKey(""); }}>
              Sign out
            </button>
            <button className="btn-primary text-sm" onClick={() => setShowCreate(true)}>
              + New Subscription
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <StatsBar apiKey={apiKey} refresh={refresh} />

        {/* Tabs */}
        <div className="flex gap-1 mt-8 mb-6 border-b border-[var(--border)]">
          {(["subscriptions", "deliveries"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-medium capitalize transition-colors relative ${
                tab === t ? "text-[var(--accent)]" : "text-[var(--text-dim)] hover:text-[var(--text)]"
              }`}
            >
              {t}
              {tab === t && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent)]" />
              )}
            </button>
          ))}
        </div>

        {tab === "subscriptions" && (
          <SubscriptionList
            apiKey={apiKey}
            refresh={refresh}
            onRefresh={triggerRefresh}
          />
        )}
        {tab === "deliveries" && (
          <DeliveryLog apiKey={apiKey} refresh={refresh} />
        )}
      </main>

      {showCreate && (
        <CreateSubscriptionModal
          apiKey={apiKey}
          onClose={() => setShowCreate(false)}
          onCreated={() => { triggerRefresh(); setShowCreate(false); }}
        />
      )}
    </div>
  );
}
