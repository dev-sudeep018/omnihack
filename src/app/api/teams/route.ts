import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, getDemoUser } from "@/server/db";
import { findMatches } from "@/server/match";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const teams = await db.team.findMany({
    include: { hackathon: { select: { slug: true, title: true, tagsJson: true, submissionDeadline: true } } },
  });
  return NextResponse.json({
    teams: teams.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      maxSize: t.maxSize,
      needSkills: parseJson<string[]>(t.needSkillsJson, []),
      members: parseJson(t.membersJson, []),
      hackathon: {
        slug: t.hackathon.slug,
        title: t.hackathon.title,
        requiredSkills: parseJson<string[]>(t.hackathon.tagsJson, []),
        deadline: t.hackathon.submissionDeadline.toISOString(),
      },
      userSkills,
    })),
  });
}

const Body = z.object({
  requiredSkills: z.array(z.string()).default([]),
  teamSkills: z.array(z.string()).default([]),
  limit: z.number().int().min(1).max(20).default(8),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { gaps, matches } = findMatches(parsed.data);
  return NextResponse.json({ gaps, matches });
}
