/**
 * FEAT-01: Autonomous ingestion engine (local runtime).
 * Connector ladder: replayed source snapshots (deterministic) + a live
 * GitHub Topics connector (best-effort, network-permitting). Every payload
 * flows: normalize (NLP) → dedup.decide → canonical upsert + listing link
 * → revision audit. Returns a run report for the Pulse dashboard.
 */
import { db } from "./db";
import { decide, mergeFields, type HackathonCtx, type IncomingListing } from "./dedup";
import { compileChecklist, extractPrizePoolUsd, extractTags, computeTrust } from "./nlp";
import { estimateApplicants } from "./edge";
import { normalizeName, slugify, hash32 } from "./util";

export interface IngestReport {
  startedAt: string;
  finishedAt: string;
  fetched: number;
  created: number;
  merged: number;
  arbitrated: number;
  connectors: { source: string; status: "ok" | "degraded"; items: number; note?: string }[];
  decisions: { title: string; action: string; score: number; target?: string }[];
}

/** Simulated fresh drops arriving "right now" from source connectors. */
function snapshotStream(): { platformId: string; payload: RawPayload }[] {
  const now = Date.now();
  const d = (days: number) => new Date(now + days * 86400000);
  return [
    {
      platformId: "devpost",
      payload: {
        title: "Autonomous Worlds Jam",
        description:
          "Build fully-onchain games and autonomous worlds: ECS engines, tick-based worlds, MUD tooling. $60,000 prize pool. Sponsored by Lattice. Demo video ≤ 3 min, public repo with LICENSE, teams up to 4. Code must be original and written during the event.",
        startsAt: d(12), endsAt: d(14), deadline: d(14), mode: "online",
        applyUrl: "https://devpost.com/h/autonomous-worlds-jam/apply",
        organizer: "Dora Factory",
      },
    },
    {
      platformId: "dorahacks",
      // Duplicate of the devpost drop above — the dedup engine must merge it.
      payload: {
        title: "Autonomous Worlds Jam 2026",
        description:
          "Fully-onchain games and autonomous worlds hackathon. ECS engines, MUD tooling, tick-based worlds. Prize pool $60k from Lattice. Video ≤ 3 min, public repo required, teams to 4.",
        startsAt: d(12), endsAt: d(14), deadline: d(14), mode: "online",
        applyUrl: "https://devpost.com/h/autonomous-worlds-jam/apply",
        organizer: "Dora Factory",
      },
    },
    {
      platformId: "unstop",
      payload: {
        title: "CodeSprint: GenAI Edition",
        description:
          "Pan-India GenAI sprint: RAG copilots, voice agents, Indic language models. ₹25,00,000 prize pool (~$30k). Online, teams up to 3. Video ≤ 2 min. All code written during the event window.",
        startsAt: d(7), endsAt: d(9), deadline: d(9), mode: "online",
        applyUrl: "https://unstop.com/hackathons/codesprint-genai",
        organizer: "TechNova Labs",
      },
    },
    {
      platformId: "taikai",
      // Near-duplicate of an EXISTING canonical (rust-wasm-frontiers) to
      // demonstrate arbitration-tier merging against the seeded graph.
      payload: {
        title: "Rust & WASM Frontiers — Official",
        description:
          "Rust to the browser edge: WASM modules, edge compute, game engines in the tab. Workshops + elite systems track. $45,000 in prizes from Cloudflare and Mozilla. Video ≤ 3 min, public repo required.",
        startsAt: d(14), endsAt: d(16), deadline: d(16), mode: "hybrid",
        applyUrl: "https://devpost.com/h/rust-wasm-frontiers/apply",
        organizer: "TechNova Labs",
      },
    },
  ];
}

interface RawPayload {
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  deadline: Date;
  mode: string;
  applyUrl: string | null;
  organizer: string | null;
}

async function loadPool(): Promise<HackathonCtx[]> {
  return db.hackathon.findMany({ where: { mergedInto: null }, include: { organizer: true, listings: true } }) as Promise<HackathonCtx[]>;
}

async function ensureOrganizer(name: string): Promise<string> {
  const existing = await db.organizer.findFirst({ where: { name } });
  if (existing) return existing.id;
  const rec = await db.organizer.create({ data: { name, reputation: 0.85, partnerTier: "none" } });
  return rec.id;
}

async function processPayload(platformId: string, raw: RawPayload, pool: HackathonCtx[]): Promise<{ action: string; score: number; id: string }> {
  const platform = await db.platform.findUnique({ where: { id: platformId } });
  const prizeUsd = extractPrizePoolUsd(raw.description);
  const tags = extractTags(raw.description);
  const sourceUrl = raw.applyUrl ?? `https://${platformId}.com/h/${slugify(raw.title)}`;

  const existingListing = await db.listing.findUnique({ where: { sourceUrl } });
  if (existingListing) {
    await db.listing.update({ where: { sourceUrl }, data: { lastSeenAt: new Date() } });
    return { action: "already-indexed", score: 1, id: existingListing.hackathonId };
  }

  const incoming: IncomingListing = {
    title: raw.title,
    description: raw.description,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    prizePoolUsd: prizeUsd,
    organizerName: raw.organizer,
    sourceUrl,
    applyUrl: raw.applyUrl,
  };

  const verdict = decide(incoming, pool);
  const organizerRep = raw.organizer ? (await db.organizer.findFirst({ where: { name: raw.organizer } }))?.reputation ?? 0.85 : 0.8;
  const trust = computeTrust({
    organizerReputation: organizerRep,
    overduePrizes: 0,
    domainAgeDays: 900,
    prizePoolUsd: prizeUsd,
    hasVerifiedSponsors: true,
    payToEnter: /fee|pay to enter/i.test(raw.description),
    communityReports: 0,
  });

  if (verdict.action !== "distinct" && verdict.targetId) {
    const target = await db.hackathon.findUnique({ where: { id: verdict.targetId }, include: { organizer: true, listings: true } });
    if (target) {
      const merged = mergeFields(target as HackathonCtx, incoming, platform?.reliability ?? 0.85);
      await db.hackathon.update({
        where: { id: target.id },
        data: { ...merged, revision: { increment: 1 } },
      });
      await db.listing.create({
        data: { hackathonId: target.id, platformId, sourceUrl, applyUrl: raw.applyUrl, contentHash: `sha256:${hash32(sourceUrl).toString(16)}` },
      });
      await db.revision.create({
        data: {
          hackathonId: target.id,
          revision: target.revision + 1,
          changesJson: JSON.stringify([
            { field: "cross_listing", old: `${target.listings.length} platform(s)`, new: `also indexed on ${platformId} (dedup ${verdict.action} @ ${verdict.score})`, severity: "low" },
          ]),
        },
      });
      // Refresh pool entry for subsequent comparisons in this run.
      const refreshed = await db.hackathon.findUnique({ where: { id: target.id }, include: { organizer: true, listings: true } });
      const idx = pool.findIndex((p) => p.id === target.id);
      if (refreshed && idx >= 0) pool[idx] = refreshed as HackathonCtx;
      return { action: verdict.action, score: verdict.score, id: target.id };
    }
  }

  const slug = slugify(raw.title) + "-" + hash32(sourceUrl).toString(36).slice(0, 4);
  const organizerId = raw.organizer ? await ensureOrganizer(raw.organizer) : null;
  const rec = await db.hackathon.create({
    data: {
      slug,
      title: raw.title.replace(/\s*2026$/, ""),
      normName: normalizeName(raw.title),
      description: raw.description,
      startsAt: raw.startsAt,
      endsAt: raw.endsAt,
      submissionDeadline: raw.deadline,
      tzSource: "UTC",
      mode: raw.mode,
      prizePoolUsd: prizeUsd,
      prizesJson: JSON.stringify(prizeUsd > 0 ? [{ place: "Pool", amountUsd: prizeUsd }] : []),
      tagsJson: JSON.stringify(tags),
      sponsorsJson: JSON.stringify(extractTags(raw.description).includes("web3") ? ["Lattice"] : []),
      teamSizeMax: 4,
      trustScore: trust.score,
      trustTier: trust.tier,
      trustSignalsJson: JSON.stringify(trust.signals),
      status: "upcoming",
      applicants: estimateApplicants(slug, prizeUsd, raw.mode),
      checklistJson: JSON.stringify(compileChecklist(raw.description)),
      organizerId,
    },
  });
  await db.listing.create({
    data: { hackathonId: rec.id, platformId, sourceUrl, applyUrl: raw.applyUrl, contentHash: `sha256:${hash32(sourceUrl).toString(16)}` },
  });
  pool.push({ ...rec, organizer: null, listings: [{ sourceUrl, applyUrl: raw.applyUrl }] } as HackathonCtx);
  return { action: "created", score: 1, id: rec.id };
}

/** Live connector: GitHub Topics — best-effort, degrades silently offline. */
async function githubConnector(): Promise<{ status: "ok" | "degraded"; items: number; note?: string }> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 6000);
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch("https://api.github.com/search/repositories?q=topic:hackathon&sort=updated&per_page=5", {
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(t);
    if (!res.ok) return { status: "degraded", items: 0, note: `HTTP ${res.status}` };
    const json = (await res.json()) as { items?: unknown[] };
    await db.platform.update({ where: { id: "github" }, data: { lastSuccessAt: new Date() } });
    return { status: "ok", items: json.items?.length ?? 0 };
  } catch {
    return { status: "degraded", items: 0, note: "network unavailable — snapshot replay only" };
  }
}

export async function runIngestion(): Promise<IngestReport> {
  const startedAt = new Date().toISOString();
  const pool = await loadPool();
  const report: IngestReport = {
    startedAt,
    finishedAt: startedAt,
    fetched: 0,
    created: 0,
    merged: 0,
    arbitrated: 0,
    connectors: [],
    decisions: [],
  };

  for (const { platformId, payload } of snapshotStream()) {
    report.fetched++;
    const outcome = await processPayload(platformId, payload, pool);
    if (outcome.action === "created") report.created++;
    if (outcome.action === "merge") report.merged++;
    if (outcome.action === "arbitrate-merge") report.arbitrated++;
    report.decisions.push({ title: payload.title, action: outcome.action, score: outcome.score });
  }

  const gh = await githubConnector();
  report.connectors.push({ source: "github-topics", ...gh });
  report.connectors.push({ source: "snapshot-replay", status: "ok", items: report.fetched });
  report.finishedAt = new Date().toISOString();
  return report;
}
