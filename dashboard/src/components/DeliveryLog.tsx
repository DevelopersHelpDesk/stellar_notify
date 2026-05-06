"use client";
import useSWR from "swr";
import { useState } from "react";

const fetcher = (url: string, key: string) =>
  fetch(url, { headers: { Authorization: `Bearer ${key}` } }).then((r) => r.json());

function statusBadge(status: string) {
  const map: Record<string, string> = {
    delivered: "badge-delivered",
    pending: "badge-pending",
    failed: "badge-failed",
  };
  return `badge ${map[status] || ""}`;
}

export default function DeliveryLog({ apiKey, refresh }: { apiKey: string; refresh: number }) {
  const [statusFilter, setStatusFilter] = useState("all");

  const url = `/api/deliveries?limit=100${statusFilter !== "all" ? `&status=${statusFilter}` : ""}`;

  const { data, isLoading, mutate } = useSWR(
    [url, apiKey, refresh],
    ([u, k]) => fetcher(u, k),
    { refreshInterval: 10_000 }
  );

  const retry = async (id: string) => {
    await fetch(`/api/deliveries/${id}/retry`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    mutate();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex gap-2 mb-4">
        {["all", "delivered", "pending", "failed"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors capitalize ${
              statusFilter === s
                ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-dim)]"
                : "border-[var(--border)] text-[var(--text-dim)] hover:border-[var(--accent)]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="card p-4 h-14 animate-pulse opacity-40" />
          ))}
        </div>
      )}

      {!isLoading && Array.isArray(data) && data.length === 0 && (
        <div className="card p-12 text-center">
          <div className="text-3xl mb-3">📬</div>
          <p className="text-[var(--text-dim)] text-sm">No deliveries found</p>
        </div>
      )}

      {!isLoading && Array.isArray(data) && data.length > 0 && (
        <div className="space-y-2">
          {data.map((d: any) => (
            <div key={d.id} className="card p-4 flex items-center gap-4 flex-wrap">
              <span className={statusBadge(d.status)}>{d.status}</span>
              <span className="font-mono text-xs text-[var(--text-dim)]">{d.event_type}</span>
              <span className="font-mono text-xs text-[var(--text-dim)] flex-1 truncate">
                sub: {d.subscription_id?.slice(0, 8)}…
              </span>
              <span className="text-xs text-[var(--text-dim)]">
                {d.attempts} attempt{d.attempts !== 1 ? "s" : ""}
              </span>
              <span className="text-xs text-[var(--text-dim)]">
                {d.created_at ? new Date(d.created_at).toLocaleString() : ""}
              </span>
              {d.status === "failed" && (
                <button
                  className="btn-ghost text-xs"
                  onClick={() => retry(d.id)}
                >
                  Retry
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
