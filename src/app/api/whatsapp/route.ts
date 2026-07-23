import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleInbound } from "@/server/whatsapp";
import { db, getDemoUser } from "@/server/db";
import { hash32 } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meta Cloud API webhook verification handshake. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");
  if (token && challenge) {
    return new NextResponse(token === "omnihack_verify" ? challenge : "forbidden", {
      status: token === "omnihack_verify" ? 200 : 403,
    });
  }
  return NextResponse.json({ service: "omnihack-whatsapp-gateway", status: "ok" });
}

const Body = z.object({ text: z.string().min(1).max(1000) });

/**
 * Local message ingress — same handler the real Meta webhook POST invokes.
 * Replies are also persisted to the notification outbox (idempotent).
 */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await getDemoUser();
  const replies = await handleInbound(parsed.data.text);

  for (const [i, r] of replies.entries()) {
    const key = `wa:${user.id}:${hash32(parsed.data.text + i)}`;
    await db.notification.upsert({
      where: { idempotencyKey: key },
      create: {
        userId: user.id,
        channel: "whatsapp",
        template: r.kind,
        payloadJson: JSON.stringify(r),
        idempotencyKey: key,
        status: "delivered",
      },
      update: {},
    });
  }

  return NextResponse.json({ replies });
}
