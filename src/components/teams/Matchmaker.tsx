"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Users, Sparkles } from "lucide-react";
import type { TeamMatchDTO } from "@/lib/types";
import { cn } from "@/components/ui";

const QUICK_NEEDS = [
  { label: "Agentic AI Global (llm, ai-agents, python, devtooling)", skills: ["llm", "ai-agents", "python", "devtooling"] },
  { label: "Solana Sprint (solana, rust, depin, web3)", skills: ["solana", "rust", "depin", "web3"] },
  { label: "ZK Bangalore (zk-proofs, solidity, rust)", skills: ["zk-proofs", "solidity", "rust"] },
];

const YOUR_SKILLS = ["rust", "python", "react", "llm", "ai-agents", "wasm"];

export function Matchmaker() {
  const [required, setRequired] = useState<string[]>(QUICK_NEEDS[0].skills);
  const [matches, setMatches] = useState<TeamMatchDTO[] | null>(null);
  const [gaps, setGaps] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());

  const find = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requiredSkills: required, teamSkills: YOUR_SKILLS, limit: 6 }),
      });
      const json = await res.json();
      setMatches(json.matches ?? []);
      setGaps(json.gaps ?? []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="glass mb-5 rounded-2xl p-5">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">your skill vector</div>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {YOUR_SKILLS.map((s) => <span key={s} className="chip border-cyanx/30 text-cyanx">{s}</span>)}
        </div>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">target event requirements</div>
        <div className="mb-4 grid gap-2">
          {QUICK_NEEDS.map((q) => (
            <button
              key={q.label}
              onClick={() => setRequired(q.skills)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left text-[12px] transition-all",
                required === q.skills ? "border-neon/50 bg-neon/10 text-neon" : "border-edge bg-abyss text-mute hover:text-slate-200",
              )}
            >
              {q.label}
            </button>
          ))}
        </div>
        <button onClick={find} disabled={loading} className="flex items-center gap-2 rounded-xl border border-neon/40 bg-neon/15 px-5 py-2 text-[13px] font-semibold text-neon hover:bg-neon/25">
          <Sparkles size={14} /> {loading ? "Scoring 300 candidates…" : "Run matchmaker"}
        </button>
      </div>

      {matches && (
        <>
          <div className="mb-3 flex items-center gap-2 text-[13px] text-mute">
            <Users size={14} className="text-vio" />
            Team gaps to fill:
            {gaps.length ? gaps.map((g) => <span key={g} className="chip border-amber/40 text-amber">{g}</span>) : <span className="text-neon">none</span>}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {matches.map((m, i) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="glass glass-hover rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-neon to-cyanx font-display text-sm font-bold text-void">{m.candidate.initials}</span>
                  <div>
                    <div className="text-[14px] font-semibold text-slate-100">{m.candidate.display}</div>
                    <div className="font-mono text-[10px] text-faint">{m.candidate.timezone} · {m.candidate.tzOverlapHrs}h overlap · reliability {Math.round(m.candidate.reliability * 100)}%</div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="font-display text-2xl font-semibold text-neon">{Math.round(m.score * 100)}</div>
                    <div className="font-mono text-[9px] uppercase tracking-widest text-faint">match</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.candidate.skills.map((s) => (
                    <span key={s.name} className={cn("chip", m.fillsGaps.includes(s.name) ? "border-neon/50 bg-neon/10 text-neon" : "")}>{s.name} L{s.level}</span>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {Object.entries(m.breakdown).map(([k, v]) => (
                    <div key={k} className="rounded-md border border-edge bg-abyss px-1.5 py-1 text-center">
                      <div className="font-mono text-[11px] text-slate-200">{Math.round((v as number) * 100)}</div>
                      <div className="font-mono text-[8px] uppercase tracking-wider text-faint">{k.slice(0, 8)}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[11.5px] leading-4 text-mute">{m.explanation}</p>
                <button
                  onClick={() => setAccepted((s) => new Set(s).add(m.id))}
                  disabled={accepted.has(m.id)}
                  className={cn(
                    "mt-3 w-full rounded-lg border py-2 text-[12px] font-medium transition-all",
                    accepted.has(m.id) ? "border-neon/40 bg-neon/10 text-neon" : "border-edge bg-panel text-slate-200 hover:border-neon/40 hover:text-neon",
                  )}
                >
                  {accepted.has(m.id) ? "✓ Intro sent — expect a WhatsApp ping" : "Request intro"}
                </button>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
