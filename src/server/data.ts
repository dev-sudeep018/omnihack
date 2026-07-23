/** Data access + DTO serialization for the canonical hackathon graph. */
import type { Prisma } from "@prisma/client";
import type { FeedQuery, HackathonDTO } from "@/lib/types";
import { db } from "./db";
import { computeEdge } from "./edge";
import { parseJson } from "./util";

const hackathonInclude = {
  listings: true,
  organizer: true,
  tracked: true,
} satisfies Prisma.HackathonInclude;

export type HackathonRow = Prisma.HackathonGetPayload<{ include: typeof hackathonInclude }>;

export function serialize(h: HackathonRow, userSkills: string[] = [], userWinRate = 0.12): HackathonDTO {
  const tags = parseJson<string[]>(h.tagsJson, []);
  const daysLeft = Math.max(0, (h.submissionDeadline.getTime() - Date.now()) / 86400000);
  const edge = computeEdge({
    hackathonId: h.id,
    prizePoolUsd: h.prizePoolUsd,
    applicants: h.applicants,
    daysToDeadline: daysLeft,
    teamSizeMax: h.teamSizeMax,
    tags,
    userSkills,
    userWinRate,
    teamCompleteness: 0.72,
  });

  return {
    id: h.id,
    slug: h.slug,
    title: h.title,
    description: h.description,
    startsAt: h.startsAt.toISOString(),
    endsAt: h.endsAt.toISOString(),
    submissionDeadline: h.submissionDeadline.toISOString(),
    tzSource: h.tzSource,
    mode: h.mode,
    regions: parseJson<string[]>(h.regionsJson, ["GLOBAL"]),
    teamSizeMin: h.teamSizeMin,
    teamSizeMax: h.teamSizeMax,
    prizePoolUsd: h.prizePoolUsd,
    prizes: parseJson(h.prizesJson, []),
    tags,
    sponsors: parseJson<string[]>(h.sponsorsJson, []),
    difficulty: h.difficulty,
    trustScore: h.trustScore,
    trustTier: h.trustTier,
    trustSignals: parseJson(h.trustSignalsJson, []),
    status: h.status,
    organizer: h.organizer?.name ?? null,
    applicants: h.applicants,
    listings: h.listings.map((l) => ({ platformId: l.platformId, sourceUrl: l.sourceUrl, applyUrl: l.applyUrl })),
    edge,
    checklist: parseJson(h.checklistJson, []),
    revision: h.revision,
    trackedState: h.tracked[0]?.pipelineState ?? null,
  };
}

export async function queryFeed(q: FeedQuery, userSkills: string[]): Promise<HackathonDTO[]> {
  const where: Prisma.HackathonWhereInput = {
    mergedInto: null,
    status: { in: ["upcoming", "live"] },
  };
  if (q.mode) where.mode = q.mode;
  if (q.difficulty) where.difficulty = q.difficulty;
  if (q.prizeMin) where.prizePoolUsd = { gte: q.prizeMin };
  if (q.deadlineBefore) where.submissionDeadline = { lte: new Date(q.deadlineBefore) };
  if (q.hideBlocked !== false) where.trustTier = { not: "blocked" };
  if (q.q) {
    where.OR = [
      { title: { contains: q.q } },
      { description: { contains: q.q } },
      { sponsorsJson: { contains: q.q } },
      { tagsJson: { contains: q.q } },
    ];
  }

  const rows = await db.hackathon.findMany({ where, include: hackathonInclude });
  let dtos = rows.map((r) => serialize(r, userSkills));

  if (q.tags?.length) {
    dtos = dtos.filter((d) => q.tags!.every((t) => d.tags.includes(t)));
  }
  if (q.region && q.region !== "GLOBAL") {
    dtos = dtos.filter((d) => d.regions.includes("GLOBAL") || d.regions.includes(q.region!));
  }
  if (q.teamSizeMin) {
    dtos = dtos.filter((d) => d.teamSizeMax >= q.teamSizeMin!);
  }
  if (q.sponsor) {
    const s = q.sponsor.toLowerCase();
    dtos = dtos.filter((d) => d.sponsors.some((sp) => sp.toLowerCase().includes(s)));
  }

  switch (q.sort ?? "edge") {
    case "edge":
      dtos.sort((a, b) => (b.edge?.score ?? 0) - (a.edge?.score ?? 0));
      break;
    case "deadline":
      dtos.sort((a, b) => a.submissionDeadline.localeCompare(b.submissionDeadline));
      break;
    case "prize":
      dtos.sort((a, b) => b.prizePoolUsd - a.prizePoolUsd);
      break;
    case "newest":
      dtos.sort((a, b) => b.revision - a.revision || a.submissionDeadline.localeCompare(b.submissionDeadline));
      break;
  }
  return dtos;
}

export async function getHackathon(idOrSlug: string, userSkills: string[]): Promise<HackathonDTO | null> {
  const row = await db.hackathon.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: hackathonInclude,
  });
  return row ? serialize(row, userSkills) : null;
}

export async function feedStats() {
  const [active, platforms, listings, agg] = await Promise.all([
    db.hackathon.count({ where: { mergedInto: null, status: { in: ["upcoming", "live"] } } }),
    db.platform.count(),
    db.listing.count(),
    db.hackathon.aggregate({ _sum: { prizePoolUsd: true }, where: { mergedInto: null, status: { in: ["upcoming", "live"] } } }),
  ]);
  return {
    activeHackathons: active,
    platforms,
    listingsIndexed: listings,
    totalPrizeUsd: Math.round(agg._sum.prizePoolUsd ?? 0),
  };
}
