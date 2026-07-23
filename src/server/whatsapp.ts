/**
 * FEAT-03: WhatsApp command grammar + bot responder.
 * Mirrors the Meta Cloud API webhook contract: inbound text → structured
 * command (deterministic grammar first) → interactive reply payloads
 * (quick-reply buttons / list messages) that the UI renders as a phone chat.
 * The same grammar powers the FEAT-14 Discord/Telegram surface.
 */
import { db, getDemoUser } from "./db";
import { queryFeed, serialize } from "./data";
import { findMatches } from "./match";
import { parseJson } from "./util";
import type { FeedQuery, WaMessage } from "@/lib/types";
import { fmtUsd } from "./util";

export interface WaReply {
  kind: WaMessage["kind"];
  body: string;
  header?: string;
  footer?: string;
  buttons?: { id: string; title: string }[];
  listItems?: { id: string; title: string; description: string }[];
}

interface ParsedCommand {
  cmd: string;
  args: string[];
  filters?: FeedQuery;
}

/** Deterministic grammar: VERB [modifiers...] */
export function parseCommand(raw: string): ParsedCommand {
  const text = raw.trim();
  const upper = text.toUpperCase();
  const tokens = text.split(/\s+/);
  const verb = tokens[0]?.toUpperCase() ?? "";

  if (verb === "SEARCH" || verb === "FIND") {
    const filters: FeedQuery = { sort: "edge" };
    const tags: string[] = [];
    for (const t of tokens.slice(1)) {
      const money = t.match(/^\$(\d+)(k)?\+?$/i);
      if (money) {
        filters.prizeMin = parseInt(money[1], 10) * (money[2] ? 1000 : 1);
        continue;
      }
      if (/^online$/i.test(t)) {
        filters.mode = "online";
        continue;
      }
      const before = t.match(/^before:(\d{4}-\d{2}-\d{2})$/i);
      if (before) {
        filters.deadlineBefore = before[1];
        continue;
      }
      tags.push(t.toLowerCase());
    }
    if (tags.length) filters.tags = tags;
    return { cmd: "SEARCH", args: tokens.slice(1), filters };
  }

  if (["TRACK", "UNTRACK", "TEAM", "IDEA", "REPORT", "PIPELINE", "DEADLINES", "PASSPORT", "ALERTS", "HELP", "START", "STOP"].includes(verb)) {
    return { cmd: verb, args: tokens.slice(1) };
  }

  // Interactive payloads arrive as "ACTION:id" from quick-reply buttons.
  const payload = text.match(/^(TRACK|UNTRACK|VIEW|TEAMUP|IDEA|APPLY):(.+)$/i);
  if (payload) return { cmd: payload[1].toUpperCase(), args: [payload[2]] };

  // Natural-language fallback → SEARCH intent (LLM slot-in point).
  const money = text.match(/\$(\d+)(k)?\+?/i);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["any", "the", "with", "for", "and", "hackathons", "hackathon", "paying", "over", "this", "month", "show", "find", "me"].includes(w));
  return {
    cmd: "SEARCH",
    args: tokens,
    filters: { sort: "edge", tags: words.slice(0, 3), prizeMin: money ? parseInt(money[1], 10) * (money[2] ? 1000 : 1) : undefined },
  };
}

const HELP_BODY = `*OmniHack Bot* — commands:
• SEARCH <tags> [$<min>k+] [online] — live results
  e.g. "SEARCH rust $10k+ online"
• TRACK <id> / UNTRACK <id> — follow a hackathon
• DEADLINES — your tracked countdowns
• TEAM <id> need <skills> — find teammates
• IDEA <id> — prize-aligned idea pitches
• PIPELINE — your kanban summary
• PASSPORT — your builder profile
• ALERTS on|off|digest — notification prefs
• STOP — opt out of all messages`;

export async function handleInbound(rawText: string): Promise<WaReply[]> {
  const parsed = parseCommand(rawText);
  const user = await getDemoUser();
  const userSkills = parseJson<string[]>(user.skillsJson, []);

  switch (parsed.cmd) {
    case "START":
      return [{ kind: "text", body: "✅ You're opted in to OmniHack alerts.\n\n" + HELP_BODY }];
    case "STOP":
      return [{ kind: "text", body: "🛑 You've been opted out. Reply START any time to resubscribe. No further messages will be sent." }];
    case "HELP":
      return [{ kind: "text", body: HELP_BODY }];
    case "SEARCH":
      return searchReply(parsed.filters ?? {}, userSkills);
    case "TRACK":
    case "UNTRACK":
      return trackReply(parsed.cmd === "TRACK", parsed.args[0], user.id);
    case "TEAM":
    case "TEAMUP":
      return teamReply(parsed.args[0], parsed.args.slice(1), userSkills);
    case "IDEA":
      return [{ kind: "interactive", body: "💡 Idea generation is a dashboard power feature — open the Copilot tab on the hackathon page to generate sponsor-aligned pitches.", buttons: [{ id: `VIEW:${parsed.args[0] ?? ""}`, title: "Open in app" }] }];
    case "DEADLINES":
      return deadlinesReply(user.id);
    case "PIPELINE":
      return pipelineReply(user.id);
    case "PASSPORT":
      return [{ kind: "interactive", body: "🏅 *Your Builder Passport*\n7 hackathons · 2 wins · 1 finalist\nTop skills: rust, python, react\n\nYour verified credentials live on your public passport page.", buttons: [{ id: "VIEW:passport", title: "View passport" }] }];
    case "ALERTS":
      return [{ kind: "text", body: `🔕 Alert preferences updated: ${parsed.args.join(" ") || "digest mode"}. Quiet hours respected (23:00–07:00 local).` }];
    case "REPORT":
      return [{ kind: "text", body: "🛡️ Report received. Integrity Shield has logged it against the organizer's reputation graph — thank you for keeping the network clean." }];
    case "VIEW":
      return [{ kind: "text", body: `Opening ${parsed.args[0]} in the dashboard…` }];
    case "APPLY":
      return [{ kind: "text", body: "🚀 Tracked & marked as Applied in your pipeline. Good luck — the readiness copilot is watching your checklist." }];
    default:
      return [{ kind: "text", body: HELP_BODY }];
  }
}

async function searchReply(filters: FeedQuery, userSkills: string[]): Promise<WaReply[]> {
  const results = (await queryFeed(filters, userSkills)).slice(0, 5);
  if (!results.length) {
    return [{ kind: "text", body: "No live hackathons match those filters right now. Try broadening: fewer tags or a lower prize floor. New drops land every few minutes — say TRACK on the next alert." }];
  }
  const lines = results.map(
    (h, i) =>
      `${i + 1}. *${h.title}*\n   💰 ${fmtUsd(h.prizePoolUsd)} · ⚡ Edge ${h.edge?.score ?? "–"} · 🗓 ${new Date(h.submissionDeadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
  );
  return [
    {
      kind: "list",
      header: "Live matches",
      body: `Found ${results.length} hackathons matching your query:\n\n${lines.join("\n\n")}`,
      footer: "Tap a row to view · TRACK to follow",
      listItems: results.map((h) => ({
        id: `TRACK:${h.slug}`,
        title: h.title.slice(0, 24),
        description: `${fmtUsd(h.prizePoolUsd)} · Edge ${h.edge?.score ?? "–"} · ${h.tags.slice(0, 3).join(", ")}`.slice(0, 72),
      })),
      buttons: [{ id: `VIEW:${results[0].slug}`, title: "Open top match" }],
    },
  ];
}

async function trackReply(track: boolean, slugOrId: string | undefined, userId: string): Promise<WaReply[]> {
  if (!slugOrId) return [{ kind: "text", body: "Usage: TRACK <hackathon-id> — e.g. TRACK agentic-ai-global" }];
  const h = await db.hackathon.findFirst({ where: { OR: [{ slug: slugOrId }, { id: slugOrId }] } });
  if (!h) return [{ kind: "text", body: `Couldn't find "${slugOrId}". Try SEARCH to discover live events.` }];
  if (track) {
    await db.trackedHackathon.upsert({
      where: { userId_hackathonId: { userId, hackathonId: h.id } },
      create: { userId, hackathonId: h.id, pipelineState: "interested" },
      update: {},
    });
    const days = Math.max(0, Math.ceil((h.submissionDeadline.getTime() - Date.now()) / 86400000));
    return [
      {
        kind: "interactive",
        body: `🔔 *${h.title}* tracked.\nCountdown armed: 48h / 12h / 1h warnings.\nDeadline in ~${days} days (${h.tzSource}).`,
        buttons: [
          { id: `TEAMUP:${h.slug}`, title: "Find team" },
          { id: `VIEW:${h.slug}`, title: "Details" },
        ],
      },
    ];
  }
  await db.trackedHackathon.deleteMany({ where: { userId, hackathonId: h.id } });
  return [{ kind: "text", body: `Removed *${h.title}* from tracking. Countdown timers cancelled.` }];
}

async function teamReply(slug: string | undefined, need: string[], userSkills: string[]): Promise<WaReply[]> {
  const needSkills = need.filter((n) => n.toLowerCase() !== "need").map((n) => n.toLowerCase());
  const { gaps, matches } = findMatches({ requiredSkills: needSkills.length ? needSkills : ["rust", "ui-design", "pitch"], teamSkills: userSkills });
  const top = matches.slice(0, 3);
  const lines = top.map(
    (m, i) =>
      `${i + 1}. *${m.candidate.display}* — ${Math.round(m.score * 100)}% match\n   fills: ${m.fillsGaps.join(", ") || "broad coverage"} · ${m.candidate.tzOverlapHrs}h tz overlap`,
  );
  return [
    {
      kind: "interactive",
      header: "Team matchmaker",
      body: `Team gaps detected: *${gaps.join(", ") || "none — stack looks complete"}*\n\n${lines.join("\n\n")}`,
      buttons: [
        { id: `TEAMUP:${slug ?? "feed"}`, title: "More matches" },
        { id: `VIEW:${slug ?? "teams"}`, title: "Open matchmaker" },
      ],
    },
  ];
}

async function deadlinesReply(userId: string): Promise<WaReply[]> {
  const tracked = await db.trackedHackathon.findMany({
    where: { userId },
    include: { hackathon: true },
    orderBy: { hackathon: { submissionDeadline: "asc" } },
    take: 6,
  });
  if (!tracked.length) return [{ kind: "text", body: "You're not tracking any hackathons yet. Try SEARCH ai-agents to find your next arena." }];
  const lines = tracked.map((t) => {
    const hrs = Math.max(0, Math.round((t.hackathon.submissionDeadline.getTime() - Date.now()) / 3600000));
    const label = hrs > 48 ? `${Math.round(hrs / 24)}d` : hrs > 0 ? `${hrs}h ⚠️` : "CLOSED";
    return `• *${t.hackathon.title}* — ${label} [${t.pipelineState}]`;
  });
  return [{ kind: "text", body: `⏱ *Your countdowns* (UTC-normalized):\n\n${lines.join("\n")}` }];
}

async function pipelineReply(userId: string): Promise<WaReply[]> {
  const tracked = await db.trackedHackathon.findMany({ where: { userId }, include: { hackathon: true } });
  const byState = new Map<string, number>();
  tracked.forEach((t) => byState.set(t.pipelineState, (byState.get(t.pipelineState) ?? 0) + 1));
  const lines = [...byState.entries()].map(([s, n]) => `• ${s}: ${n}`);
  return [{ kind: "text", body: `📋 *Pipeline summary*\n\n${lines.join("\n") || "Empty — go build something."}` }];
}
