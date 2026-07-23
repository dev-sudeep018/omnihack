"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Trophy, Medal, Rocket, Copy, Check, ExternalLink, Fingerprint, Share2 } from "lucide-react";
import { Badge, EdgeScoreDial, cn, fmtDate, fmtUsd } from "@/components/ui";

interface PassportData {
  profile: { handle: string; name: string; publicUrl: string; skills: string[]; reliability: number };
  stats: { hackathons: number; wins: number; finalists: number; prizeTotalUsd: number; winRate: number };
  credentials: {
    id: string;
    hackathon: string;
    slug: string;
    result: string;
    prizeUsd: number;
    projectUrl: string | null;
    repoUrl: string | null;
    credential: string;
    issuedAt: string;
    endedAt: string;
  }[];
}

const RESULT_STYLE: Record<string, { label: string; tone: "neon" | "cyan" | "mute"; icon: typeof Trophy }> = {
  winner: { label: "Winner", tone: "neon", icon: Trophy },
  finalist: { label: "Finalist", tone: "cyan", icon: Medal },
  submitted: { label: "Submitted", tone: "mute", icon: Rocket },
};

export function PassportView() {
  const [data, setData] = useState<PassportData | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/passport").then((r) => r.json()).then(setData);
  }, []);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard unavailable — ignore */
    }
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
  };

  if (!data) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="skeleton h-44 rounded-xl lg:col-span-1" />
        <div className="skeleton h-44 rounded-xl lg:col-span-2" />
        <div className="skeleton h-64 rounded-xl lg:col-span-3" />
      </div>
    );
  }

  const { profile, stats, credentials } = data;
  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}${profile.publicUrl}` : profile.publicUrl;

  return (
    <div className="space-y-5">
      {/* Identity card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass neon-ring relative overflow-hidden rounded-2xl p-6"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-vio/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-neon/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-vio to-cyanx font-display text-xl font-bold text-void">
            {profile.name.split(" ").map((p) => p[0]).join("")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-slate-100">{profile.name}</h2>
              <Badge tone="vio">
                <Fingerprint size={11} /> did:omnihack:{profile.handle.replace("@", "")}
              </Badge>
            </div>
            <div className="mt-1 font-mono text-xs text-mute">{profile.handle}</div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.skills.map((s) => (
                <Badge key={s} tone="cyan">{s}</Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <EdgeScoreDial score={Math.round(profile.reliability * 100)} size={64} />
            <span className="font-mono text-[10px] uppercase tracking-widest text-faint">reliability</span>
          </div>
          <button
            onClick={() => copy("url", publicUrl)}
            className="flex items-center gap-2 rounded-lg border border-neon/30 bg-neon/10 px-3.5 py-2 text-[12.5px] font-medium text-neon transition-colors hover:bg-neon/20"
          >
            {copied === "url" ? <Check size={14} /> : <Share2 size={14} />}
            {copied === "url" ? "Copied" : "Share passport"}
          </button>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: "Hackathons", value: String(stats.hackathons) },
          { label: "Wins", value: String(stats.wins), accent: true },
          { label: "Finalist", value: String(stats.finalists) },
          { label: "Prize Total", value: fmtUsd(stats.prizeTotalUsd), accent: true },
          { label: "Win Rate", value: `${Math.round(stats.winRate * 100)}%` },
        ].map((s) => (
          <div key={s.label} className={cn("glass rounded-xl p-4", s.accent && "neon-ring")}>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">{s.label}</div>
            <div className={cn("mt-1 font-display text-2xl font-semibold", s.accent ? "text-gradient" : "text-slate-100")}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Verifiable credentials */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-100">Verifiable Credentials</h3>
          <span className="font-mono text-[11px] text-faint">{credentials.length} minted · signed by omnihack-issuer</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {credentials.map((c, i) => {
            const style = RESULT_STYLE[c.result] ?? RESULT_STYLE.submitted;
            const Icon = style.icon;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass glass-hover group rounded-xl p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/hackathons/${c.slug}`} className="block truncate text-[14px] font-medium text-slate-100 hover:text-neon">
                      {c.hackathon}
                    </Link>
                    <div className="mt-0.5 font-mono text-[10.5px] text-faint">
                      ended {fmtDate(c.endedAt)} · issued {fmtDate(c.issuedAt)}
                    </div>
                  </div>
                  <Badge tone={style.tone}>
                    <Icon size={11} /> {style.label}
                  </Badge>
                </div>
                {c.prizeUsd > 0 && (
                  <div className="mt-2 font-display text-lg font-semibold text-neon">{fmtUsd(c.prizeUsd)}</div>
                )}
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-edge bg-abyss/70 px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-mute">{c.credential}</span>
                  <button
                    onClick={() => copy(c.id, c.credential)}
                    className="shrink-0 text-faint transition-colors hover:text-neon"
                    title="Copy credential JWT"
                  >
                    {copied === c.id ? <Check size={12} className="text-neon" /> : <Copy size={12} />}
                  </button>
                </div>
                <div className="mt-2.5 flex gap-2">
                  {c.projectUrl && (
                    <a href={c.projectUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] text-cyanx hover:underline">
                      Demo <ExternalLink size={10} />
                    </a>
                  )}
                  {c.repoUrl && (
                    <a href={c.repoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] text-cyanx hover:underline">
                      Repo <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
