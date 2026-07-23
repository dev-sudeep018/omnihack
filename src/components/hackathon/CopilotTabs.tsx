"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, ListChecks, Users, Sparkles, CheckCircle2, AlertTriangle, XCircle, Circle } from "lucide-react";
import type { HackathonDTO, IdeaPitch, ReadinessReport, TeamMatchDTO } from "@/lib/types";
import { cn, fmtUsd } from "@/components/ui";

const TABS = [
  { id: "ideas", label: "Idea Generator", icon: Lightbulb, feat: "FEAT-06" },
  { id: "readiness", label: "Readiness Copilot", icon: ListChecks, feat: "FEAT-07" },
  { id: "team", label: "Team Gaps", icon: Users, feat: "FEAT-04" },
] as const;

export function CopilotTabs({ hackathon }: { hackathon: HackathonDTO }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("ideas");
  return (
    <div className="glass rounded-2xl">
      <div className="flex border-b border-edge">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-2 border-b-2 px-5 py-3 text-[13px] font-medium transition-all",
                tab === t.id ? "border-neon text-neon" : "border-transparent text-mute hover:text-slate-200",
              )}
            >
              <Icon size={14} />
              {t.label}
              <span className="font-mono text-[9px] text-faint">{t.feat}</span>
            </button>
          );
        })}
      </div>
      <div className="p-5">
        {tab === "ideas" && <IdeasPanel hackathon={hackathon} />}
        {tab === "readiness" && <ReadinessPanel hackathon={hackathon} />}
        {tab === "team" && <TeamPanel hackathon={hackathon} />}
      </div>
    </div>
  );
}

function IdeasPanel({ hackathon }: { hackathon: HackathonDTO }) {
  const [ideas, setIdeas] = useState<IdeaPitch[] | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/copilot/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId: hackathon.id, count: 3 }),
      });
      const json = await res.json();
      setIdeas(json.ideas ?? []);
    } finally {
      setLoading(false);
    }
  };

  if (!ideas) {
    return (
      <div className="py-8 text-center">
        <Sparkles size={22} className="mx-auto mb-3 text-neon" />
        <p className="mx-auto max-w-md text-[13px] text-mute">
          Generate 3 prize-aligned MVP pitches ranked by judging-criteria alignment for{" "}
          <span className="text-slate-200">{hackathon.title}</span>
          {hackathon.sponsors.length > 0 && <> — weighted toward {hackathon.sponsors.join(", ")} tracks</>}.
        </p>
        <button onClick={generate} disabled={loading} className="mt-4 rounded-xl border border-neon/40 bg-neon/15 px-5 py-2 text-[13px] font-semibold text-neon hover:bg-neon/25">
          {loading ? "Analyzing prize criteria…" : "Generate ideas"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {ideas.map((idea, i) => (
        <motion.div key={idea.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="rounded-xl border border-edge bg-abyss/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-display text-[15px] font-semibold text-slate-100">{idea.title}</div>
              <div className="text-[12px] italic text-cyanx">{idea.hook}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-display text-lg font-semibold text-neon">{Math.round(idea.criteriaAlignment * 100)}%</div>
              <div className="font-mono text-[9px] uppercase tracking-widest text-faint">criteria fit</div>
            </div>
          </div>
          <p className="mt-2 text-[12.5px] leading-5 text-mute">{idea.description}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div>
              <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-faint">MVP stack</div>
              <div className="flex flex-wrap gap-1">{idea.mvpStack.map((s) => <span key={s} className="chip">{s}</span>)}</div>
            </div>
            <div className="md:col-span-2">
              <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-faint">48h execution plan</div>
              <div className="grid gap-0.5">
                {idea.tasks48h.slice(0, 4).map((t) => (
                  <div key={t.hour} className="flex gap-2 text-[11px] text-mute">
                    <span className="w-10 shrink-0 font-mono text-cyanx">h{t.hour}</span>
                    <span className="truncate">{t.task}</span>
                    <span className="ml-auto shrink-0 text-faint">{t.owner}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      ))}
      <button onClick={() => setIdeas(null)} className="text-[12px] text-cyanx hover:underline">← regenerate</button>
    </div>
  );
}

function ReadinessPanel({ hackathon }: { hackathon: HackathonDTO }) {
  const [report, setReport] = useState<ReadinessReport | null>(null);
  const [artifacts, setArtifacts] = useState({ repoPublic: true, hasLicense: false, readmeComplete: false, videoMinutes: 4, sponsorDoc: false, formDrafted: false });
  const [loading, setLoading] = useState(false);

  const evaluate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/copilot/readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId: hackathon.id, artifacts }),
      });
      setReport(await res.json());
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (n: number) => (n >= 80 ? "text-neon" : n >= 50 ? "text-amber" : "text-danger");
  const statusIcon = (s: string) =>
    s === "pass" ? <CheckCircle2 size={14} className="text-neon" /> : s === "warn" ? <AlertTriangle size={14} className="text-amber" /> : s === "fail" ? <XCircle size={14} className="text-danger" /> : <Circle size={14} className="text-faint" />;

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3">
        {([
          ["repoPublic", "Repo is public"],
          ["hasLicense", "LICENSE added"],
          ["readmeComplete", "README complete"],
          ["sponsorDoc", "Sponsor API documented"],
          ["formDrafted", "Form drafted"],
        ] as const).map(([key, label]) => (
          <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-edge bg-abyss px-3 py-2 text-[12px] text-mute">
            <input type="checkbox" checked={artifacts[key]} onChange={(e) => setArtifacts((a) => ({ ...a, [key]: e.target.checked }))} className="accent-[#b6f34c]" />
            {label}
          </label>
        ))}
        <label className="flex items-center gap-2 rounded-lg border border-edge bg-abyss px-3 py-2 text-[12px] text-mute">
          Video min
          <input type="number" min={0} max={10} value={artifacts.videoMinutes} onChange={(e) => setArtifacts((a) => ({ ...a, videoMinutes: Number(e.target.value) }))} className="w-14 rounded border border-edge bg-panel px-1.5 py-0.5 text-slate-200 outline-none" />
        </label>
      </div>
      <button onClick={evaluate} disabled={loading} className="rounded-xl border border-cyanx/40 bg-cyanx/10 px-5 py-2 text-[13px] font-semibold text-cyanx hover:bg-cyanx/20">
        {loading ? "Checking rules…" : "Evaluate readiness"}
      </button>

      {report && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5">
          <div className="mb-3 flex items-center gap-4">
            <span className={cn("font-display text-3xl font-semibold", scoreColor(report.readinessScore))}>{report.readinessScore}</span>
            <span className="text-[12px] text-mute">readiness score — {report.readinessScore >= 80 ? "clear to submit" : report.readinessScore >= 50 ? "fix blockers before deadline" : "disqualification risk"}</span>
          </div>
          <div className="grid gap-2">
            {report.checklist.map((item, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border border-edge bg-abyss/60 px-3 py-2">
                {statusIcon(item.status)}
                <span className="text-[12.5px] text-slate-200">{item.item}</span>
                {item.severity === "blocking" && <span className="rounded border border-danger/40 bg-danger/10 px-1.5 py-0.5 font-mono text-[9px] text-danger">BLOCKING</span>}
                {item.detail && <span className="ml-auto text-right text-[11px] text-faint">{item.detail}</span>}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function TeamPanel({ hackathon }: { hackathon: HackathonDTO }) {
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
        body: JSON.stringify({ requiredSkills: hackathon.tags, teamSkills: ["rust", "python", "react"], limit: 4 }),
      });
      const json = await res.json();
      setMatches(json.matches ?? []);
      setGaps(json.gaps ?? []);
    } finally {
      setLoading(false);
    }
  };

  if (!matches) {
    return (
      <div className="py-8 text-center">
        <Users size={22} className="mx-auto mb-3 text-vio" />
        <p className="mx-auto max-w-md text-[13px] text-mute">
          Required stack for this event: <span className="text-slate-200">{hackathon.tags.join(", ")}</span>.
          The matchmaker scores 300 candidates by complementarity to your gaps, timezone overlap, and reliability.
        </p>
        <button onClick={find} disabled={loading} className="mt-4 rounded-xl border border-vio/40 bg-vio/15 px-5 py-2 text-[13px] font-semibold text-vio hover:bg-vio/25">
          {loading ? "Scoring candidates…" : "Find teammates"}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 text-[12.5px] text-mute">
        Detected gaps: {gaps.length ? gaps.map((g) => <span key={g} className="chip mr-1 border-amber/40 text-amber">{g}</span>) : <span className="text-neon">none — your stack covers this event</span>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {matches.map((m) => (
          <div key={m.id} className="rounded-xl border border-edge bg-abyss/60 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyanx to-vio font-display text-xs font-bold text-void">{m.candidate.initials}</span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium text-slate-100">{m.candidate.display}</div>
                <div className="font-mono text-[10px] text-faint">{m.candidate.timezone} · {m.candidate.hackathonsDone} events</div>
              </div>
              <div className="ml-auto font-display text-lg font-semibold text-neon">{Math.round(m.score * 100)}%</div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {m.candidate.skills.map((s) => (
                <span key={s.name} className={cn("chip", m.fillsGaps.includes(s.name) && "border-neon/40 text-neon")}>{s.name} ·{s.level}</span>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] leading-4 text-mute">{m.explanation}</p>
            <button
              onClick={() => setAccepted((s) => new Set(s).add(m.id))}
              disabled={accepted.has(m.id)}
              className={cn(
                "mt-3 w-full rounded-lg border py-1.5 text-[12px] font-medium transition-all",
                accepted.has(m.id) ? "border-neon/40 bg-neon/10 text-neon" : "border-edge bg-panel text-slate-200 hover:border-vio/40 hover:text-vio",
              )}
            >
              {accepted.has(m.id) ? "Intro requested — they'll ping you on WhatsApp" : "Request intro"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export { fmtUsd };
