"use client";
import { useState } from "react";

export default function ApiKeySetup({ onKeySet }: { onKeySet: (key: string) => void }) {
  const [key, setKey] = useState("");

  return (
    <div className="min-h-screen relative z-10 flex flex-col items-center justify-center px-6">
      {/* Glow orb */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[var(--accent)] opacity-5 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md animate-fade-in">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] flex items-center justify-center text-[#040b14] font-bold">
            SN
          </div>
          <div>
            <h1 className="font-mono text-xl font-semibold text-[var(--accent)]">stellar-notify</h1>
            <p className="text-xs text-[var(--text-dim)]">Webhook engine for Stellar events</p>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-1">Enter your API key</h2>
          <p className="text-sm text-[var(--text-dim)] mb-6">
            Issue a key via <code>POST /api/auth/keys</code> with your admin password, then paste it below.
          </p>

          <div className="space-y-4">
            <div>
              <label>API Key</label>
              <input
                type="password"
                placeholder="snk_…"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && key && onKeySet(key)}
              />
            </div>
            <button
              className="btn-primary w-full"
              onClick={() => key && onKeySet(key)}
              disabled={!key.startsWith("snk_")}
            >
              Continue →
            </button>
          </div>
        </div>

        <p className="text-xs text-center text-[var(--text-dim)] mt-6">
          <a href="https://github.com/stellar-notify/stellar-notify" className="hover:text-[var(--accent)] transition-colors">
            View on GitHub
          </a>
          {" · "}
          <a href="https://github.com/stellar-notify/stellar-notify/blob/main/README.md" className="hover:text-[var(--accent)] transition-colors">
            Documentation
          </a>
        </p>
      </div>
    </div>
  );
}
