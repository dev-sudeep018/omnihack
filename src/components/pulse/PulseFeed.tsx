"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Loader2, GitMerge, PlusCircle, Scale, CheckCircle2, AlertTriangle, Radio } from "lucide-react";
import type { RevisionDTO } from "@/lib/types";
import { Badge, cn, fmtUsd } from "@/components/ui";

interface IngestReport {
  startedAt: string;
  finishedAt: string;
  fetched: number;
  created: number;
  merged: number;
  arbitrated: number;
  connectors: { source: string; status: "ok" | "degraded"; items: number; note?: string }[];
  decisions: { title: string; action: string; score: number; target?: string }[];
}

interface PulseItem extends RevisionDTO {
  hackathonSlug: string;
  hackathonTitle: string;
}

const SEVERITY_STYLE: Record<string, { dot: string; badge: "danger" | "amber" | "mute" }> = {
  high: { dot: "#f36c4c", badge: "danger" },
  medium: { dot: "#f3c44c", badge: "amber" },
  low: { dot: "#4ce3f3", badge: "mute" },
};

const ACTION_STYLE: Record<string, { icon: typeof GitMerge; tone: "neon" | "cyan" | "amber" | "mute"; label: string }> = {
  created: { icon: PlusCircle, tone: "neon", label: "created" },
  merged: { icon: GitMerge, tone: "cyan", label: "auto-merged" },
  arbitrated: { icon: Scale, tone: "amber", label: "arbitrated" },
  "already-indexed": { icon: CheckCircle2, tone: "mute", label: "already indexed" },
};

function timeAgo(iso: string): string {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

function fieldVal(field: string, v: string): string {
  if (/prize/i.test(field)) {
    const n = Number(v);
    if (!Number.isNaN(n) && v.trim() !== "") return fmtUsd(n);
  }
  if (/at|deadline|date/i.test(field)) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  return v.length > 60 ? `${v.slice(0, 60)}…` : v;
}

export function PulseFeed() {
  const [items, setItems] = useState<PulseItem[] | null>(null);
  const [report, setReport] = useState<IngestReport | null>(null);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/pulse");
    const json = await res.json();
    setItems(json.items ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runIngestion = async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      setReport(await res.json());
      await load();
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Ingestion control deck */}
      <div className="glass neon-ring rounded-xl p-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-neon/30 bg-neon/10 text-neon">
            <Radio size={18} />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse-dot rounded-full bg-neon" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[15px] font-semibold text-slate-100">Ingestion Engine</h3>
            <p className="text-[12px] text-mute">
              Replays the connector stream through NLP normalization → dedup scoring (0.30 name · 0.20 desc · 0.15 date · 0.15 organizer · 0.10 prize · 0.10 cross-ref).
            </p>
          </div>
          <button
            onClick={runIngestion}
            disabled={running}
            className="flex items-center gap-2 rounded-lg bg-neon px-4 py-2.5 text-[13px] font-semibold text-void transition-all hover:brightness-110 disabled:opacity-50"
          >
            {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
            {running ? "Ingesting…" : "Run ingestion cycle"}
          </button>
        </div>

        <AnimatePresence>
          {report && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-edge pt-4 sm:grid-cols-4">
                {[
                  { label: "fetched", value: report.fetched },
                  { label: "created", value: report.created },
                  { label: "auto-merged", value: report.merged },
                  { label: "arbitrated", value: report.arbitrated },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg border border-edge bg-abyss/60 p-3 text-center">
                    <div className="font-display text-xl font-semibold text-neon">{s.value}</div>
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-faint">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* connectors */}
              <div className="mt-3 flex flex-wrap gap-2">
                {report.connectors.map((c) => (
                  <span
                    key={c.source}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10.5px]",
                      c.status === "ok" ? "border-neon/25 bg-neon/5 text-neon" : "border-amber/30 bg-amber/5 text-amber",
                    )}
                    title={c.note}
                  >
                    {c.status === "ok" ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                    {c.source} · {c.items}
                  </span>
                ))}
              </div>

              {/* decisions */}
              <div className="mt-3 space-y-1.5">
                {report.decisions.map((d, i) => {
                  const st = ACTION_STYLE[d.action] ?? ACTION_STYLE["already-indexed"];
                  const Icon = st.icon;
                  return (
                    <div key={i} className="flex items-center gap-2.5 rounded-lg border border-edge/60 bg-abyss/40 px-3 py-2 text-[12px]">
                      <Icon size={13} className={cn("shrink-0", st.tone === "neon" ? "text-neon" : st.tone === "cyan" ? "text-cyanx" : st.tone === "amber" ? "text-amber" : "text-faint")} />
                      <span className="min-w-0 flex-1 truncate text-slate-200">{d.title}</span>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <span className="font-mono text-[10.5px] text-faint">score {d.score.toFixed(2)}</span>
                      {d.target && <span className="hidden font-mono text-[10px] text-faint sm:inline">→ {d.target}</span>}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Revision timeline */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-100">Change Feed</h3>
          <span className="font-mono text-[11px] text-faint">{items?.length ?? "…"} revisions · newest first</span>
        </div>
        {!items ? (
          <div className="space-y-2.5">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
        ) : items.length === 0 ? (
          <div className="glass rounded-xl p-8 text-center text-[13px] text-mute">
            No revisions yet — run an ingestion cycle to generate change events.
          </div>
        ) : (
          <div className="relative space-y-3 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-edge">
            {items.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.4) }}
                className="relative pl-6"
              >
                <span
                  className="absolute left-1 top-4 h-2.5 w-2.5 rounded-full border-2 border-void"
                  style={{ backgroundColor: SEVERITY_STYLE[r.changes[0]?.severity ?? "low"].dot }}
                />
                <div className="glass glass-hover rounded-xl p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/hackathons/${r.hackathonSlug}`} className="text-[13.5px] font-medium text-slate-100 hover:text-neon">
                      {r.hackathonTitle}
                    </Link>
                    <Badge tone="mute">rev {r.revision}</Badge>
                    <span className="ml-auto font-mono text-[10.5px] text-faint">{timeAgo(r.detectedAt)}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {r.changes.map((c, j) => (
                      <div key={j} className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        <Badge tone={SEVERITY_STYLE[c.severity]?.badge ?? "mute"} className="font-mono text-[9.5px]">{c.field}</Badge>
                        <span className="font-mono text-mute line-through decoration-danger/50">{fieldVal(c.field, c.old)}</span>
                        <span className="text-faint">→</span>
                        <span className="font-mono text-neon">{fieldVal(c.field, c.new)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
