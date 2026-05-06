"use client";
import useSWR from "swr";

const fetcher = (url: string, key: string) =>
  fetch(url, { headers: { Authorization: `Bearer ${key}` } }).then((r) => r.json());

export default function StatsBar({ apiKey, refresh }: { apiKey: string; refresh: number }) {
  const { data: subs } = useSWR(
    [`/api/subscriptions`, apiKey, refresh],
    ([url, key]) => fetcher(url, key),
    { refreshInterval: 10_000 }
  );

  const { data: deliveries } = useSWR(
    [`/api/deliveries?limit=200`, apiKey, refresh],
    ([url, key]) => fetcher(url, key),
    { refreshInterval: 10_000 }
  );

  const activeCount = Array.isArray(subs) ? subs.filter((s: any) => s.active).length : "—";
  const totalSubs = Array.isArray(subs) ? subs.length : "—";
  const delivered = Array.isArray(deliveries) ? deliveries.filter((d: any) => d.status === "delivered").length : "—";
  const failed = Array.isArray(deliveries) ? deliveries.filter((d: any) => d.status === "failed").length : "—";
  const pending = Array.isArray(deliveries) ? deliveries.filter((d: any) => d.status === "pending").length : "—";

  const stats = [
    { label: "Active Subscriptions", value: activeCount, accent: true },
    { label: "Total Subscriptions", value: totalSubs },
    { label: "Delivered", value: delivered },
    { label: "Pending", value: pending },
    { label: "Failed", value: failed },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="card p-4">
          <div className={`text-2xl font-mono font-semibold ${s.accent ? "text-[var(--accent)]" : ""}`}>
            {s.value}
          </div>
          <div className="text-xs text-[var(--text-dim)] mt-1">{s.label}</div>
        </div>
      ))}
    </div>
  );
}
