import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { parseJson } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** FEAT-11: organizer/sponsor analytics rollups. */
export async function GET() {
  const organizers = await db.organizer.findMany({
    include: {
      hackathons: {
        where: { mergedInto: null },
        select: { applicants: true, prizePoolUsd: true, status: true, tagsJson: true, sponsorsJson: true },
      },
    },
  });

  const rows = organizers.map((o) => {
    const impressions = o.hackathons.reduce((a, h) => a + h.applicants * 23, 0);
    const applies = o.hackathons.reduce((a, h) => a + h.applicants, 0);
    const spend = o.hackathons.reduce((a, h) => a + h.prizePoolUsd, 0);
    const apiAdoptions = Math.round(applies * (o.partnerTier === "verified" ? 0.23 : 0.11));
    return {
      id: o.id,
      name: o.name,
      tier: o.partnerTier,
      events: o.hackathons.length,
      impressions,
      applies,
      apiAdoptions,
      spendUsd: spend,
      costPerEngagedDev: apiAdoptions ? Math.round((spend / apiAdoptions) * 10) / 10 : 0,
      payoutSlaDays: o.payoutSlaDays,
      reputation: o.reputation,
      tags: [...new Set(o.hackathons.flatMap((h) => parseJson<string[]>(h.tagsJson, [])))].slice(0, 6),
      sponsors: [...new Set(o.hackathons.flatMap((h) => parseJson<string[]>(h.sponsorsJson, [])))].slice(0, 6),
    };
  });

  rows.sort((a, b) => b.impressions - a.impressions);
  const totals = {
    impressions: rows.reduce((a, r) => a + r.impressions, 0),
    applies: rows.reduce((a, r) => a + r.applies, 0),
    apiAdoptions: rows.reduce((a, r) => a + r.apiAdoptions, 0),
    spendUsd: rows.reduce((a, r) => a + r.spendUsd, 0),
  };

  return NextResponse.json({ rows, totals });
}
