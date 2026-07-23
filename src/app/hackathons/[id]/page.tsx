import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldAlert, Zap } from "lucide-react";
import { db, getDemoUser } from "@/server/db";
import { getHackathon } from "@/server/data";
import { parseJson } from "@/server/util";
import { Badge, fmtDate, fmtUsd, PlatformDots, SectionTitle, TrustBadge } from "@/components/ui";
import { CountdownTimer } from "@/components/CountdownTimer";
import { TrackPanel } from "@/components/hackathon/TrackPanel";
import { CopilotTabs } from "@/components/hackathon/CopilotTabs";
import type { RevisionDTO } from "@/lib/types";
import { DIFFICULTY_LABELS, MODE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const SEVERITY_STYLE: Record<string, string> = {
  high: "border-danger/40 bg-danger/10 text-danger",
  medium: "border-amber/40 bg-amber/10 text-amber",
  low: "border-edge bg-abyss text-mute",
};

export default async function HackathonDetailPage({ params }: { params: { id: string } }) {
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const hackathon = await getHackathon(params.id, userSkills);
  if (!hackathon) notFound();

  const revisionsRaw = await db.revision.findMany({
    where: { hackathonId: hackathon.id },
    orderBy: { detectedAt: "desc" },
  });
  const revisions: RevisionDTO[] = revisionsRaw.map((r) => ({
    id: r.id,
    revision: r.revision,
    detectedAt: r.detectedAt.toISOString(),
    changes: parseJson(r.changesJson, []),
  }));

  const h = hackathon;

  return (
    <div>
      <Link href="/feed" className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-mute hover:text-slate-200">
        <ArrowLeft size={13} /> Back to feed
      </Link>

      {/* HEADER */}
      <div className="glass mb-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <TrustBadge tier={h.trustTier} score={h.trustScore} signals={h.trustSignals} />
              <Badge tone={h.mode === "online" ? "cyan" : "vio"}>{MODE_LABELS[h.mode] ?? h.mode}</Badge>
              <Badge>{DIFFICULTY_LABELS[h.difficulty]}</Badge>
              <Badge tone="mute">rev {h.revision}</Badge>
            </div>
            <h1 className="font-display text-3xl font-semibold text-slate-100">{h.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-mute">
              <span>{h.organizer ?? "Independent"}</span>
              <span>· {fmtDate(h.startsAt, { year: "numeric" })} → {fmtDate(h.endsAt, { year: "numeric" })}</span>
              <span>· tz {h.tzSource}</span>
              <PlatformDots listings={h.listings} />
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">submission deadline</div>
            <div className="mt-1.5"><CountdownTimer deadline={h.submissionDeadline} /></div>
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[13.5px] leading-6 text-mute">{h.description}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <TrackPanel hackathonId={h.id} tracked={!!h.trackedState} />
          {h.listings[0]?.applyUrl && (
            <a href={h.listings[0].applyUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-cyanx/40 bg-cyanx/10 px-4 py-2 text-[13px] font-medium text-cyanx transition-colors hover:bg-cyanx/20">
              1-Click Apply <ExternalLink size={13} />
            </a>
          )}
          <a href="/api/calendar.ics" className="rounded-xl border border-edge bg-abyss px-4 py-2 text-[13px] text-mute transition-colors hover:text-slate-200">
            Sync calendar (.ics)
          </a>
        </div>
      </div>

      {/* FACT GRID */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="glass rounded-xl p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-faint">Prize pool</div>
          <div className="mt-1 font-display text-xl font-semibold text-neon">{fmtUsd(h.prizePoolUsd)}</div>
          <div className="mt-1 space-y-0.5">
            {h.prizes.slice(0, 3).map((p, i) => (
              <div key={i} className="text-[11px] text-mute">{p.place}: {fmtUsd(p.amountUsd)}</div>
            ))}
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-faint">Edge Score</div>
          <div className="mt-1 font-display text-xl font-semibold text-cyanx">{h.edge?.score ?? "–"}/100</div>
          <div className="mt-1 text-[11px] text-mute">
            P(win) {((h.edge?.pWin ?? 0) * 100).toFixed(1)}% · EV {fmtUsd(h.edge?.evUsd ?? 0)}
          </div>
          <div className="text-[11px] text-mute">field: {h.edge?.competitionDensity} · {h.applicants.toLocaleString()} hackers</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-faint">Team & regions</div>
          <div className="mt-1 font-display text-xl font-semibold text-slate-100">{h.teamSizeMin}–{h.teamSizeMax}</div>
          <div className="mt-1 text-[11px] text-mute">{h.regions.join(" · ")}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-faint">Sponsors</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {h.sponsors.map((s) => <span key={s} className="chip border-vio/30 text-vio">{s}</span>)}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {h.tags.map((t) => <span key={t} className="chip">{t}</span>)}
          </div>
        </div>
      </div>

      {/* EDGE FACTORS */}
      {h.edge && (
        <div className="glass mb-5 rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-neon/80">
            <Zap size={11} /> FEAT-05 · Why this score
          </div>
          <ul className="grid gap-1.5 md:grid-cols-2">
            {h.edge.topFactors.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-[12.5px] text-mute">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-neon" /> {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* TRUST SIGNALS */}
      {h.trustSignals.filter((s) => s.severity !== "info").length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber/30 bg-amber/5 p-5">
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amber">
            <ShieldAlert size={12} /> FEAT-12 · Integrity Shield signals
          </div>
          {h.trustSignals.filter((s) => s.severity !== "info").map((s, i) => (
            <div key={i} className="py-0.5 text-[12.5px] text-amber/90">• {s.detail}</div>
          ))}
        </div>
      )}

      {/* COPILOT */}
      <SectionTitle kicker="FEAT-04 · 06 · 07" title="Competition Copilot" sub="Generate prize-aligned ideas, evaluate submission readiness, and fill your team's skill gaps — all against this event's actual criteria." />
      <CopilotTabs hackathon={h} />

      {/* PULSE TIMELINE */}
      <div className="mt-8">
        <SectionTitle kicker="FEAT-13 · LIVE EVENT PULSE" title="Change history" sub="Every material change detected on source pages — deadline moves, prize edits, judge announcements." />
        {revisions.length === 0 ? (
          <div className="glass rounded-2xl p-6 text-[13px] text-mute">No material changes detected since first index. Pulse keeps watching {h.listings.length} source{h.listings.length > 1 ? "s" : ""}.</div>
        ) : (
          <div className="space-y-3">
            {revisions.map((r) => (
              <div key={r.id} className="glass rounded-xl p-4">
                <div className="mb-2 flex items-center gap-3 font-mono text-[10px] text-faint">
                  <span className="text-cyanx">rev {r.revision}</span>
                  <span>{new Date(r.detectedAt).toLocaleString()}</span>
                </div>
                {r.changes.map((c, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2 py-1 text-[12.5px]">
                    <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${SEVERITY_STYLE[c.severity] ?? SEVERITY_STYLE.low}`}>{c.field}</span>
                    <span className="text-faint line-through">{c.old}</span>
                    <span className="text-faint">→</span>
                    <span className="font-medium text-slate-200">{c.new}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
