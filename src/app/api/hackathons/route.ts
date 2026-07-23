import { NextRequest, NextResponse } from "next/server";
import { queryFeed, feedStats } from "@/server/data";
import { getDemoUser } from "@/server/db";
import { parseJson } from "@/server/util";
import type { FeedQuery } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q: FeedQuery = {
    q: sp.get("q") ?? undefined,
    tags: sp.get("tags")?.split(",").filter(Boolean),
    prizeMin: sp.get("prizeMin") ? Number(sp.get("prizeMin")) : undefined,
    deadlineBefore: sp.get("deadlineBefore") ?? undefined,
    region: sp.get("region") ?? undefined,
    teamSizeMin: sp.get("teamSizeMin") ? Number(sp.get("teamSizeMin")) : undefined,
    difficulty: sp.get("difficulty") ? Number(sp.get("difficulty")) : undefined,
    sponsor: sp.get("sponsor") ?? undefined,
    mode: sp.get("mode") ?? undefined,
    sort: (sp.get("sort") as FeedQuery["sort"]) ?? "edge",
    hideBlocked: sp.get("showBlocked") !== "1",
  };
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const [items, stats] = await Promise.all([queryFeed(q, userSkills), feedStats()]);
  return NextResponse.json({ items, stats });
}
