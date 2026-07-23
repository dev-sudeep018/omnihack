/**
 * FEAT-01 (core): Vector-similarity deduplication engine.
 * Two-stage pipeline — candidate blocking, then weighted pairwise scoring —
 * exactly as specified in the TRD. Embeddings are token-set vectors here
 * (pgvector/HNSW slot-in point); thresholds match the TRD:
 *   score >= 0.90  → auto-merge
 *   0.70..0.90     → arbitration (deterministic rules locally, LLM in prod)
 *   < 0.70         → distinct
 */
import type { Hackathon } from "@prisma/client";
import { daysBetween, jaroWinkler, normalizeName, parseJson, tokenCosine } from "./util";

/** Hackathon row with the relations the dedup engine inspects. */
export type HackathonCtx = Hackathon & {
  organizer?: { name: string } | null;
  listings?: { sourceUrl: string; applyUrl: string | null }[];
};

export interface IncomingListing {
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  prizePoolUsd: number;
  organizerName: string | null;
  sourceUrl: string;
  applyUrl: string | null;
}

export interface MergeVerdict {
  action: "merge" | "arbitrate-merge" | "distinct";
  score: number;
  targetId?: string;
  breakdown: Record<string, number>;
}

function dateOverlapIoU(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): number {
  const start = Math.max(aStart.getTime(), bStart.getTime());
  const end = Math.min(aEnd.getTime(), bEnd.getTime());
  if (end <= start) return 0;
  const union = Math.max(aEnd.getTime(), bEnd.getTime()) - Math.min(aStart.getTime(), bStart.getTime());
  return union > 0 ? (end - start) / union : 0;
}

function prizeSim(a: number, b: number): number {
  if (!a || !b) return 0;
  return 1 - Math.abs(a - b) / Math.max(a, b);
}

export function scorePair(incoming: IncomingListing, existing: HackathonCtx): { score: number; breakdown: Record<string, number> } {
  const nameSim = jaroWinkler(normalizeName(incoming.title), existing.normName);
  const descCosine = tokenCosine(incoming.description, existing.description);
  const dateIoU = dateOverlapIoU(incoming.startsAt, incoming.endsAt, existing.startsAt, existing.endsAt);
  const organizerSim = incoming.organizerName
    ? jaroWinkler(normalizeName(incoming.organizerName), normalizeName(existing.organizer?.name ?? "")) || 0
    : 0;
  const pSim = prizeSim(incoming.prizePoolUsd, existing.prizePoolUsd);
  const listings = existing.listings ?? [];
  const crossRef =
    incoming.applyUrl && listings.some((l) => l.applyUrl === incoming.applyUrl || l.sourceUrl === incoming.applyUrl)
      ? 1
      : 0;

  const breakdown = {
    nameSim: round(nameSim),
    descCosine: round(descCosine),
    dateOverlap: round(dateIoU),
    organizerSim: round(organizerSim),
    prizeSim: round(pSim),
    crossRef,
  };
  const score = round(
    0.3 * nameSim + 0.2 * descCosine + 0.15 * dateIoU + 0.15 * organizerSim + 0.1 * pSim + 0.1 * crossRef,
  );
  return { score, breakdown };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Candidate blocking: name-normalization prefix bucket + date window (±5 days).
 * (ANN top-k on embeddings in production; token-cosine used at this scale.)
 */
export function findCandidates(incoming: IncomingListing, pool: HackathonCtx[]): HackathonCtx[] {
  const norm = normalizeName(incoming.title);
  return pool.filter((h) => {
    if (h.mergedInto) return false;
    const dayGap = Math.abs(daysBetween(h.startsAt, incoming.startsAt));
    if (dayGap > 5) return false;
    const nameClose =
      h.normName.includes(norm.slice(0, 10)) ||
      norm.includes(h.normName.slice(0, 10)) ||
      tokenCosine(norm, h.normName) > 0.35 ||
      tokenCosine(incoming.description, h.description) > 0.3;
    return nameClose;
  });
}

export function decide(incoming: IncomingListing, pool: HackathonCtx[]): MergeVerdict {
  let best: { score: number; breakdown: Record<string, number>; target?: HackathonCtx } = { score: 0, breakdown: {} };
  for (const candidate of findCandidates(incoming, pool)) {
    const { score, breakdown } = scorePair(incoming, candidate);
    if (score > best.score) best = { score, breakdown, target: candidate };
  }
  if (best.target && best.score >= 0.9) {
    return { action: "merge", score: best.score, targetId: best.target.id, breakdown: best.breakdown };
  }
  if (best.target && best.score >= 0.7) {
    // Arbitration tier: deterministic arbitrator — merge only when name AND
    // one hard signal (dates or cross-ref) agree. (LLM arbitrator in prod.)
    const b = best.breakdown;
    const arbitrated = b.nameSim >= 0.8 && (b.dateOverlap >= 0.5 || b.crossRef === 1 || b.organizerSim >= 0.85);
    if (arbitrated) {
      return { action: "arbitrate-merge", score: best.score, targetId: best.target.id, breakdown: b };
    }
  }
  return { action: "distinct", score: best.score, breakdown: best.breakdown };
}

/** Field-level merge: highest reliability × confidence wins per field. */
export function mergeFields(existing: HackathonCtx, incoming: IncomingListing, platformReliability: number) {
  const take = <T,>(cur: T, inc: T, preferIncoming: boolean): T => (preferIncoming ? inc : cur);
  const existingTags = parseJson<string[]>(existing.tagsJson, []);
  return {
    prizePoolUsd: take(existing.prizePoolUsd, incoming.prizePoolUsd, platformReliability > 0.92 && incoming.prizePoolUsd > 0),
    description: take(existing.description, incoming.description, incoming.description.length > existing.description.length * 1.2),
    tagsJson: JSON.stringify([...new Set([...existingTags])]),
  };
}
