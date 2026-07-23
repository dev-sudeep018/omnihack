"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { BellPlus, BellOff, Users, Globe, ExternalLink } from "lucide-react";
import type { HackathonDTO } from "@/lib/types";
import { Badge, cn, EdgeScoreDial, fmtDate, fmtUsd, PlatformDots, timeLeft, TrustBadge } from "@/components/ui";
import { DIFFICULTY_LABELS, MODE_LABELS } from "@/lib/constants";

export function HackathonCard({ h, nowMs, index = 0, onTrackChange }: { h: HackathonDTO; nowMs: number; index?: number; onTrackChange?: () => void }) {
  const [tracked, setTracked] = useState(!!h.trackedState);
  const [busy, setBusy] = useState(false);
  const tl = timeLeft(h.submissionDeadline, nowMs);

  const toggleTrack = async (e: React.MouseEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId: h.id, action: tracked ? "untrack" : "track" }),
      });
      setTracked(!tracked);
      onTrackChange?.();
    } finally {
      setBusy(false);
    }
  };

  const blocked = h.trustTier === "blocked";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.4) }}
    >
      <Link
        href={`/hackathons/${h.slug}`}
        className={cn(
          "glass glass-hover group relative block overflow-hidden rounded-2xl p-5",
          blocked && "opacity-75",
        )}
      >
        {blocked && <div className="absolute inset-x-0 top-0 h-0.5 bg-danger/70" />}
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <TrustBadge tier={h.trustTier} score={h.trustScore} signals={h.trustSignals} />
              <Badge tone={h.mode === "online" ? "cyan" : h.mode === "hybrid" ? "vio" : "mute"}>{MODE_LABELS[h.mode] ?? h.mode}</Badge>
              <Badge>{DIFFICULTY_LABELS[h.difficulty]}</Badge>
              {h.status === "live" && (
                <Badge tone="neon"><span className="h-1 w-1 animate-pulse-dot rounded-full bg-neon" /> LIVE NOW</Badge>
              )}
            </div>

            <h3 className="font-display text-lg font-semibold leading-6 text-slate-100 transition-colors group-hover:text-neon">
              {h.title}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-mute">
              <span className="font-medium text-slate-300">{fmtUsd(h.prizePoolUsd)}</span>
              <span>· {fmtDate(h.startsAt)} → {fmtDate(h.endsAt)}</span>
              <span className={cn(tl.urgent && "font-medium text-amber")}>· ⏱ {tl.label}</span>
              <span className="inline-flex items-center gap-1">· <Users size={11} /> 1–{h.teamSizeMax}</span>
              <span className="inline-flex items-center gap-1">· <Globe size={11} /> {h.regions.join(", ")}</span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {h.tags.slice(0, 5).map((t) => (
                <span key={t} className="chip">{t}</span>
              ))}
              {h.sponsors.slice(0, 2).map((s) => (
                <span key={s} className="chip border-vio/30 text-vio">{s}</span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-2">
            <EdgeScoreDial score={h.edge?.score ?? 0} />
            <span className="font-mono text-[9px] uppercase tracking-widest text-faint">edge score</span>
            <button
              onClick={toggleTrack}
              disabled={busy}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all",
                tracked ? "border-neon/40 bg-neon/10 text-neon" : "border-edge bg-abyss text-mute hover:border-line hover:text-slate-200",
              )}
            >
              {tracked ? <BellOff size={12} /> : <BellPlus size={12} />}
              {tracked ? "Tracked" : "Track"}
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-edge/60 pt-3">
          <PlatformDots listings={h.listings} />
          <span className="flex items-center gap-1 text-[11px] text-faint transition-colors group-hover:text-cyanx">
            {h.applicants.toLocaleString()} hackers in field · open <ExternalLink size={10} />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
