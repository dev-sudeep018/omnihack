import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, getDemoUser } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  hackathonId: z.string(),
  action: z.enum(["track", "untrack"]),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await getDemoUser();
  const { hackathonId, action } = parsed.data;

  if (action === "track") {
    const rec = await db.trackedHackathon.upsert({
      where: { userId_hackathonId: { userId: user.id, hackathonId } },
      create: { userId: user.id, hackathonId, pipelineState: "interested" },
      update: {},
    });
    return NextResponse.json({ ok: true, tracked: rec });
  }
  await db.trackedHackathon.deleteMany({ where: { userId: user.id, hackathonId } });
  return NextResponse.json({ ok: true });
}
