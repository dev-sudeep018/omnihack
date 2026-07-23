import { NextResponse } from "next/server";
import { db, getDemoUser } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function icsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** FEAT-08: timezone-normalized calendar feed (UTC instants, DST-safe). */
export async function GET() {
  const user = await getDemoUser();
  const tracked = await db.trackedHackathon.findMany({
    where: { userId: user.id },
    include: { hackathon: true },
  });

  const events = tracked
    .map((t) => {
      const h = t.hackathon;
      return [
        "BEGIN:VEVENT",
        `UID:${h.id}@omnihack.io`,
        `DTSTAMP:${icsDate(new Date())}`,
        `DTSTART:${icsDate(h.startsAt)}`,
        `DTEND:${icsDate(h.endsAt)}`,
        `SUMMARY:${esc(`⚑ ${h.title}`)}`,
        `DESCRIPTION:${esc(`Submission deadline: ${h.submissionDeadline.toISOString()} · Pipeline: ${t.pipelineState} · omnihack.io/hackathons/${h.slug}`)}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT48H",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(`48h left — ${h.title}`)}`,
        "END:VALARM",
        "BEGIN:VALARM",
        "TRIGGER:-PT12H",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(`12h left — ${h.title}`)}`,
        "END:VALARM",
        "END:VEVENT",
        "BEGIN:VEVENT",
        `UID:${h.id}-deadline@omnihack.io`,
        `DTSTAMP:${icsDate(new Date())}`,
        `DTSTART:${icsDate(new Date(h.submissionDeadline.getTime() - 3600000))}`,
        `DTEND:${icsDate(h.submissionDeadline)}`,
        `SUMMARY:${esc(`⏰ SUBMIT: ${h.title}`)}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT1H",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(`1h left — final submission for ${h.title}`)}`,
        "END:VALARM",
        "END:VEVENT",
      ].join("\r\n");
    })
    .join("\r\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OmniHack Protocol//Time Intelligence//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:OmniHack Deadlines",
    events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");

  return new NextResponse(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": "inline; filename=omnihack.ics" },
  });
}
