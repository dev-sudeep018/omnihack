import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const revisions = await db.revision.findMany({
    orderBy: { detectedAt: "desc" },
    take: 40,
    include: { hackathon: { select: { slug: true, title: true } } },
  });
  return NextResponse.json({
    items: revisions.map((r) => ({
      id: r.id,
      hackathonSlug: r.hackathon.slug,
      hackathonTitle: r.hackathon.title,
      revision: r.revision,
      detectedAt: r.detectedAt.toISOString(),
      changes: parseJson(r.changesJson, []),
    })),
  });
}
