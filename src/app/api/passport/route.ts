import { NextResponse } from "next/server";
import { db, getDemoUser } from "@/server/db";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getDemoUser();
  const submissions = await db.submission.findMany({
    where: { userId: user.id },
    include: { hackathon: { select: { title: true, slug: true, tagsJson: true, sponsorsJson: true, endsAt: true } } },
    orderBy: { createdAt: "desc" },
  });

  const wins = submissions.filter((s) => s.result === "winner").length;
  const finalists = submissions.filter((s) => s.result === "finalist").length;
  const prizeTotal = submissions.reduce((a, s) => a + s.prizeUsd, 0);

  return NextResponse.json({
    profile: {
      handle: user.handle,
      name: user.name,
      publicUrl: `/p/${user.handle}`,
      skills: parseJson<string[]>(user.skillsJson, []),
      reliability: user.reliability,
    },
    stats: {
      hackathons: submissions.length,
      wins,
      finalists,
      prizeTotalUsd: prizeTotal,
      winRate: submissions.length ? Math.round((wins / submissions.length) * 100) / 100 : 0,
    },
    credentials: submissions.map((s) => ({
      id: s.id,
      hackathon: s.hackathon.title,
      slug: s.hackathon.slug,
      result: s.result,
      prizeUsd: s.prizeUsd,
      projectUrl: s.projectUrl,
      repoUrl: s.repoUrl,
      credential: s.credentialJwt,
      issuedAt: s.createdAt.toISOString(),
      endedAt: s.hackathon.endsAt.toISOString(),
    })),
  });
}
