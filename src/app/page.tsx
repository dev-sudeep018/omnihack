import Link from "next/link";
import { ArrowRight, Radio, ShieldCheck, Zap } from "lucide-react";
import { feedStats, queryFeed } from "@/server/data";
import { getDemoUser } from "@/server/db";
import { parseJson } from "@/server/util";
import { FEATURES } from "@/lib/constants";
import { fmtUsd, Stat } from "@/components/ui";
import { HackathonCard } from "@/components/HackathonCard";

export const dynamic = "force-dynamic";

const PLATFORM_TICKER = [
  "devpost", "devfolio", "unstop", "MLH", "HackerEarth", "DoraHacks", "Taikai", "Kaggle",
  "GitHub Topics", "X / Twitter", "Reddit", "Discord", "Telegram", "RSS Feeds", "Tech Blogs",
];

export default async function OverviewPage() {
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const [stats, top] = await Promise.all([feedStats(), queryFeed({ sort: "edge" }, userSkills)]);

  return (
    <div className="relative">
      <div className="grid-bg pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px]" />

      {/* HERO */}
      <section className="pb-10 pt-8">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon/30 bg-neon/10 px-3 py-1 font-mono text-[11px] text-neon">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-neon" />
          INGESTION LIVE · {stats.listingsIndexed} LISTINGS ACROSS {stats.platforms} PLATFORMS
        </div>
        <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.05] text-slate-100">
          Every hackathon on the internet.{" "}
          <span className="text-gradient">One canonical feed.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-6 text-mute">
          OmniHack Protocol crawls, parses, vector-deduplicates and indexes the global hackathon
          graph in real time — then hands you an unfair advantage: win-odds scoring, team
          matchmaking, a submission copilot, and WhatsApp-native alerts.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link href="/feed" className="flex items-center gap-2 rounded-xl border border-neon/40 bg-neon/15 px-5 py-2.5 text-sm font-semibold text-neon transition-all hover:bg-neon/25">
            Open the Feed <ArrowRight size={15} />
          </Link>
          <Link href="/whatsapp" className="rounded-xl border border-edge bg-panel px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-line">
            Try the WhatsApp bot
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Active hackathons" value={String(stats.activeHackathons)} hint="canonical, deduplicated" accent />
          <Stat label="Prize pool indexed" value={fmtUsd(stats.totalPrizeUsd)} hint="USD-normalized" />
          <Stat label="Source listings" value={String(stats.listingsIndexed)} hint="merged into canonical graph" />
          <Stat label="Platforms watched" value={String(stats.platforms)} hint="24/7 autonomous ingestion" />
        </div>
      </section>

      {/* TICKER */}
      <section className="mb-10 overflow-hidden rounded-xl border border-edge bg-abyss/60 py-2.5">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap px-4">
          {[...PLATFORM_TICKER, ...PLATFORM_TICKER].map((p, i) => (
            <span key={i} className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
              <Radio size={10} className="text-cyanx" /> {p}
            </span>
          ))}
        </div>
      </section>

      {/* TOP EDGE */}
      <section className="mb-12">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-neon/80">
              <Zap size={11} /> FEAT-05 · Highest edge right now
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-100">Where your weekend is worth the most</h2>
          </div>
          <Link href="/feed" className="text-[12px] text-cyanx hover:underline">View all →</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {top.slice(0, 4).map((h, i) => (
            <HackathonCard key={h.id} h={h} nowMs={Date.now()} index={i} />
          ))}
        </div>
      </section>

      {/* FEATURE MATRIX */}
      <section className="pb-8">
        <div className="mb-1 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-neon/80">
          <ShieldCheck size={11} /> The 14-feature suite
        </div>
        <h2 className="mb-4 font-display text-xl font-semibold text-slate-100">One protocol, every pain point answered</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.code} href={f.route} className="glass glass-hover rounded-xl p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyanx">{f.code}</div>
              <div className="mt-1 text-[14px] font-medium text-slate-200">{f.name}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
