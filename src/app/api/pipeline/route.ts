import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, getDemoUser } from "@/server/db";
import { serialize, type HackathonRow } from "@/server/data";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const tracked = await db.trackedHackathon.findMany({
    where: { userId: user.id },
    include: { hackathon: { include: { listings: true, organizer: true, tracked: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    items: tracked.map((t) => ({
      trackingId: t.id,
      pipelineState: t.pipelineState,
      hackathon: serialize(t.hackathon as unknown as HackathonRow, userSkills),
    })),
  });
}

const Body = z.object({
  hackathonId: z.string(),
  state: z.enum(["interested", "applied", "team-formed", "building", "submitted", "judged"]),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await getDemoUser();
  const rec = await db.trackedHackathon.update({
    where: { userId_hackathonId: { userId: user.id, hackathonId: parsed.data.hackathonId } },
    data: { pipelineState: parsed.data.state },
  });
  return NextResponse.json({ ok: true, pipelineState: rec.pipelineState });
}
