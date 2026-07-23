import { NextRequest, NextResponse } from "next/server";
import { getHackathon } from "@/server/data";
import { db, getDemoUser } from "@/server/db";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const hackathon = await getHackathon(params.id, userSkills);
  if (!hackathon) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const revisions = await db.revision.findMany({
    where: { hackathonId: hackathon.id },
    orderBy: { detectedAt: "desc" },
  });

  return NextResponse.json({
    hackathon,
    revisions: revisions.map((r) => ({
      id: r.id,
      revision: r.revision,
      detectedAt: r.detectedAt.toISOString(),
      changes: parseJson(r.changesJson, []),
    })),
  });
}
