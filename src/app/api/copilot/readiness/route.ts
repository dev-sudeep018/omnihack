import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getHackathon } from "@/server/data";
import { getDemoUser } from "@/server/db";
import { evaluateReadiness } from "@/server/copilot";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  hackathonId: z.string(),
  artifacts: z
    .object({
      repoPublic: z.boolean().optional(),
      hasLicense: z.boolean().optional(),
      readmeComplete: z.boolean().optional(),
      videoMinutes: z.number().optional(),
      sponsorDoc: z.boolean().optional(),
      formDrafted: z.boolean().optional(),
    })
    .default({}),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);
  const hackathon = await getHackathon(parsed.data.hackathonId, userSkills);
  if (!hackathon) return NextResponse.json({ error: "not_found" }, { status: 404 });

  return NextResponse.json(evaluateReadiness(hackathon, parsed.data.artifacts));
}
