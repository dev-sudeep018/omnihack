import { NextResponse } from "next/server";
import { db, getDemoUser } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getDemoUser();
  const submissions = await db.submission.findMany({
    where: { userId: user.id },
    include: {
      hackathon: { select: { title: true, slug: true, endsAt: true, organizer: { select: { name: true, payoutSlaDays: true } } } },
      payout: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const wallets = await db.wallet.findMany({ where: { userId: user.id } });

  const items = submissions
    .filter((s) => s.prizeUsd > 0)
    .map((s) => {
      const p = s.payout;
      const daysElapsed = p ? Math.max(0, Math.round((Date.now() - s.hackathon.endsAt.getTime()) / 86400000)) : 0;
      return {
        id: s.id,
        hackathon: s.hackathon.title,
        slug: s.hackathon.slug,
        organizer: s.hackathon.organizer?.name ?? "Unknown",
        slaDays: s.hackathon.organizer?.payoutSlaDays ?? 30,
        amount: p?.amount ?? s.prizeUsd,
        currency: p?.currency ?? "USD",
        chain: p?.chain ?? null,
        txHash: p?.txHash ?? null,
        status: p?.status ?? "expected",
        dueAt: p?.dueAt.toISOString() ?? null,
        settledAt: p?.settledAt?.toISOString() ?? null,
        daysElapsed,
      };
    });

  return NextResponse.json({
    wallets: wallets.map((w) => ({ chain: w.chain, address: w.address })),
    items,
    totals: {
      settled: items.filter((i) => i.status === "settled").reduce((a, i) => a + i.amount, 0),
      pending: items.filter((i) => i.status === "pending" || i.status === "expected").reduce((a, i) => a + i.amount, 0),
      overdue: items.filter((i) => i.status === "overdue").reduce((a, i) => a + i.amount, 0),
    },
  });
}
