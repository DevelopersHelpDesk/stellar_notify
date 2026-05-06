"use client";
import useSWR from "swr";

const fetcher = (url: string, key: string) =>
  fetch(url, { headers: { Authorization: `Bearer ${key}` } }).then((r) => r.json());

function truncate(s: string, n = 20) {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export default function SubscriptionList({
  apiKey, refresh, onRefresh
}: {
  apiKey: string;
  refresh: number;
  onRefresh: () => void;
}) {
  const { data, isLoading } = useSWR(
    [`/api/subscriptions`, apiKey, refresh],
    ([url, key]) => fetcher(url, key),
    { refreshInterval: 15_000 }
  );

  const toggle = async (id: string, active: boolean) => {
    await fetch(`/api/subscriptions/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    onRefresh();
  };

  const del = async (id: string) => {
    if (!confirm("Delete this subscription?")) return;
    await fetch(`/api/subscriptions/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    onRefresh();
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1,2,3].map(i => (
          <div key={i} className="card p-5 animate-pulse h-20 opacity-40" />
        ))}
      </div>
    );
  }

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="text-4xl mb-4">🔔</div>
        <h3 className="font-semibold text-lg mb-2">No subscriptions yet</h3>
        <p className="text-sm text-[var(--text-dim)]">
          Create a subscription to start receiving Stellar event notifications.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-in">
      {data.map((sub: any) => (
        <div key={sub.id} className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`badge ${sub.active ? "badge-active" : "badge-inactive"}`}>
                {sub.active ? "● active" : "○ paused"}
              </span>
              <span className="font-mono text-xs bg-[var(--accent-dim)] text-[var(--accent)] px-2 py-0.5 rounded">
                {sub.type}
              </span>
              <span className="text-xs text-[var(--text-dim)] font-mono bg-[rgba(255,255,255,0.04)] px-2 py-0.5 rounded">
                {sub.channel}
              </span>
            </div>
            <div className="mt-2 font-semibold text-sm">
              {sub.label || <span className="text-[var(--text-dim)]">Unlabelled</span>}
            </div>
            <div className="mt-1 text-xs text-[var(--text-dim)] font-mono">
              {sub.filter?.account && <>account: {truncate(sub.filter.account, 24)}</>}
              {sub.filter?.contract_id && <>contract: {truncate(sub.filter.contract_id, 24)}</>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn-ghost text-xs"
              onClick={() => toggle(sub.id, sub.active)}
            >
              {sub.active ? "Pause" : "Resume"}
            </button>
            <button
              className="btn-ghost text-xs text-red-400 border-red-400/20 hover:border-red-400/60"
              onClick={() => del(sub.id)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
