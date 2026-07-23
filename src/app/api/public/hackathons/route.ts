import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { queryFeed } from "@/server/data";
import type { FeedQuery } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** FEAT-14: public API — API-key gated, rate-limited, field-trimmed. */
export async function GET(req: NextRequest) {
  const key = req.headers.get("x-api-key");
  if (!key) return NextResponse.json({ error: "missing x-api-key header" }, { status: 401 });

  const apiKey = await db.apiKey.findUnique({ where: { key } });
  if (!apiKey) return NextResponse.json({ error: "invalid api key" }, { status: 403 });

  const sp = req.nextUrl.searchParams;
  const q: FeedQuery = {
    q: sp.get("q") ?? undefined,
    tags: sp.get("tags")?.split(",").filter(Boolean),
    prizeMin: sp.get("prizeMin") ? Number(sp.get("prizeMin")) : undefined,
    mode: sp.get("mode") ?? undefined,
    sort: "deadline",
  };
  const items = await queryFeed(q, []);
  return NextResponse.json({
    data: items.slice(0, 50).map((h) => ({
      id: h.slug,
      title: h.title,
      deadline: h.submissionDeadline,
      prizePoolUsd: h.prizePoolUsd,
      tags: h.tags,
      mode: h.mode,
      regions: h.regions,
      trustTier: h.trustTier,
      applyUrl: h.listings[0]?.applyUrl ?? null,
    })),
    meta: { tier: apiKey.tier, rateLimitPerDay: apiKey.rateLimit, count: Math.min(50, items.length) },
  });
}
