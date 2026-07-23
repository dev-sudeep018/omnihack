import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getHackathon } from "@/server/data";
import { getDemoUser } from "@/server/db";
import { generateIdeas } from "@/server/copilot";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ hackathonId: z.string(), count: z.number().int().min(1).max(5).default(3) });

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const hackathon = await getHackathon(parsed.data.hackathonId, userSkills);
  if (!hackathon) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const ideas = generateIdeas(hackathon, userSkills, parsed.data.count);
  return NextResponse.json({ hackathon: { id: hackathon.id, title: hackathon.title }, ideas });
}
