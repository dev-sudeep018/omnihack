"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { Copy, Check, KeyRound, ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import { Badge, Stat, cn, fmtUsd } from "@/components/ui";

interface Row {
  id: string;
  name: string;
  tier: string;
  events: number;
  impressions: number;
  applies: number;
  apiAdoptions: number;
  spendUsd: number;
  costPerEngagedDev: number;
  payoutSlaDays: number;
  reputation: number;
  tags: string[];
  sponsors: string[];
}

interface RoiData {
  rows: Row[];
  totals: { impressions: number; applies: number; apiAdoptions: number; spendUsd: number };
}

const fmtNum = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

const tooltipStyle = {
  contentStyle: { backgroundColor: "#0d1420", border: "1px solid #1a2130", borderRadius: 10, fontSize: 12 },
  labelStyle: { color: "#e2e8f0", fontWeight: 600 },
  itemStyle: { color: "#8b94a7" },
} as const;

export function OrganizerDashboard() {
  const [data, setData] = useState<RoiData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/organizer/roi").then((r) => r.json()).then(setData);
  }, []);

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText("ohk_demo_public_key_2026");
    } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-3">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
        <div className="skeleton h-80 rounded-xl" />
      </div>
    );
  }

  const chartRows = data.rows.slice(0, 8).map((r) => ({ name: r.name.split(" ")[0], impressions: r.impressions, applies: r.applies }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Network Impressions" value={fmtNum(data.totals.impressions)} hint="across all listings" accent />
        <Stat label="Applications" value={fmtNum(data.totals.applies)} hint="tracked apply clicks" />
        <Stat label="API Adoptions" value={fmtNum(data.totals.apiAdoptions)} hint="devs via open API" />
        <Stat label="Prize Spend" value={fmtUsd(data.totals.spendUsd)} hint="total committed pools" />
      </div>

      {/* Chart */}
      <div className="glass rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-[15px] font-semibold text-slate-100">Reach → Conversion by Organizer</h3>
          <span className="font-mono text-[10.5px] text-faint">top 8 of {data.rows.length}</span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartRows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2130" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#8b94a7", fontSize: 11 }} axisLine={{ stroke: "#1a2130" }} tickLine={false} />
              <YAxis tick={{ fill: "#5c6577", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={fmtNum} />
              <Tooltip {...tooltipStyle} cursor={{ fill: "rgba(182,243,76,0.04)" }} formatter={(v: number) => fmtNum(v)} />
              <Legend wrapperStyle={{ fontSize: 11, color: "#8b94a7" }} />
              <Bar dataKey="impressions" fill="#4ce3f3" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar dataKey="applies" fill="#b6f34c" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ROI table */}
      <div className="glass overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-edge font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
                <th className="px-4 py-3 font-medium">Organizer</th>
                <th className="px-4 py-3 font-medium">Reputation</th>
                <th className="px-4 py-3 text-right font-medium">Events</th>
                <th className="px-4 py-3 text-right font-medium">Impressions</th>
                <th className="px-4 py-3 text-right font-medium">Applies</th>
                <th className="px-4 py-3 text-right font-medium">API Devs</th>
                <th className="px-4 py-3 text-right font-medium">Spend</th>
                <th className="px-4 py-3 text-right font-medium">$ / Engaged Dev</th>
                <th className="px-4 py-3 text-right font-medium">Payout SLA</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => {
                const conv = r.impressions ? ((r.applies / r.impressions) * 100).toFixed(1) : "0.0";
                const RepIcon = r.reputation >= 0.8 ? ShieldCheck : r.reputation >= 0.5 ? ShieldQuestion : ShieldAlert;
                const repColor = r.reputation >= 0.8 ? "text-neon" : r.reputation >= 0.5 ? "text-amber" : "text-danger";
                return (
                  <tr key={r.id} className="border-b border-edge/50 transition-colors last:border-0 hover:bg-panel/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-200">{r.name}</div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        <Badge tone={r.tier === "verified" ? "neon" : "mute"} className="text-[9.5px]">{r.tier}</Badge>
                        {r.sponsors.slice(0, 2).map((s) => (
                          <span key={s} className="text-[10px] text-faint">{s}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 font-mono text-[11px]", repColor)}>
                        <RepIcon size={12} /> {Math.round(r.reputation * 100)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">{r.events}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">{fmtNum(r.impressions)}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">
                      {fmtNum(r.applies)} <span className="text-[10px] text-faint">({conv}%)</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-cyanx">{fmtNum(r.apiAdoptions)}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">{fmtUsd(r.spendUsd)}</td>
                    <td className="px-4 py-3 text-right font-mono text-neon">${r.costPerEngagedDev.toFixed(1)}</td>
                    <td className={cn("px-4 py-3 text-right font-mono", r.payoutSlaDays > 45 ? "text-danger" : "text-slate-300")}>
                      {r.payoutSlaDays}d
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* FEAT-14: Open API */}
      <div className="glass neon-ring rounded-xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-neon/30 bg-neon/10 text-neon">
            <KeyRound size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[15px] font-semibold text-slate-100">Open API Network — FEAT-14</h3>
            <p className="text-[12px] text-mute">Serve the deduplicated graph to any app. Rate-limited, key-gated, CORS-open.</p>
          </div>
          <button
            onClick={copyKey}
            className="flex items-center gap-2 rounded-lg border border-neon/30 bg-neon/10 px-3 py-2 font-mono text-[11.5px] text-neon transition-colors hover:bg-neon/20"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            ohk_demo_public_key_2026
          </button>
        </div>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-edge bg-abyss/80 p-3.5 font-mono text-[11.5px] leading-5 text-slate-300">
{`curl -H "x-api-key: ohk_demo_public_key_2026" \\
  "${typeof window !== "undefined" ? window.location.origin : ""}/api/public/hackathons?tag=rust&prizeMin=10000"

# iCal subscription (48h / 12h / 1h VALARMs):
GET /api/calendar.ics`}
        </pre>
      </div>
    </div>
  );
}
