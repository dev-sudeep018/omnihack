/**
 * FEAT-04: AI Team Matchmaker & skill-gap engine.
 * Complementarity-first scoring: candidates are ranked by how well they fill
 * the team's *gap vector*, not by raw similarity.
 */
import type { TeamCandidate, TeamMatchDTO } from "@/lib/types";
import { hash32, seededUnit } from "./util";

const FIRST = ["Ana", "Ravi", "Mei", "Diego", "Sara", "Tom", "Priya", "Ken", "Lena", "Omar", "Zoe", "Felix", "Nia", "Igor", "Aisha", "Leo"];
const LAST = ["P.", "K.", "T.", "M.", "R.", "S.", "W.", "D.", "H.", "N.", "B.", "F.", "G.", "V.", "C.", "L."];
const SKILL_POOL = [
  "rust", "solana", "solidity", "react", "nextjs", "python", "llm", "ai-agents", "ml",
  "zk-proofs", "substrate", "wasm", "mobile", "devtooling", "security", "data-engineering",
  "cloud", "gaming", "ar-vr", "iot", "fintech", "climatetech", "ui-design", "pitch", "video",
];
const TIMEZONES = ["America/Los_Angeles", "America/New_York", "Europe/Berlin", "Europe/London", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

/** Deterministic candidate universe (300 synthetic hackers). */
export function candidateUniverse(): TeamCandidate[] {
  const out: TeamCandidate[] = [];
  for (let i = 0; i < 300; i++) {
    const seed = `cand:${i}`;
    const name = `${FIRST[hash32(seed) % FIRST.length]} ${LAST[hash32(seed + "l") % LAST.length]}`;
    const skillCount = 2 + Math.floor(seededUnit(seed + "sc") * 3);
    const skills: TeamCandidate["skills"] = [];
    for (let s = 0; s < skillCount; s++) {
      const skill = SKILL_POOL[Math.floor(seededUnit(`${seed}:sk${s}`) * SKILL_POOL.length)];
      if (!skills.some((k) => k.name === skill)) {
        skills.push({ name: skill, level: 1 + Math.floor(seededUnit(`${seed}:lv${s}`) * 5) });
      }
    }
    out.push({
      id: `u_${i.toString(36)}`,
      display: name,
      initials: name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
      skills,
      timezone: TIMEZONES[hash32(seed + "tz") % TIMEZONES.length],
      tzOverlapHrs: 2 + Math.floor(seededUnit(seed + "ov") * 8),
      languages: seededUnit(seed + "lg") > 0.5 ? ["en"] : ["en", "es"],
      reliability: Math.round((0.5 + seededUnit(seed + "rl") * 0.5) * 100) / 100,
      hackathonsDone: Math.floor(seededUnit(seed + "hd") * 18),
    });
  }
  return out;
}

export function computeGaps(requiredSkills: string[], teamSkills: string[]): string[] {
  return requiredSkills.filter((s) => !teamSkills.includes(s));
}

export function scoreCandidate(candidate: TeamCandidate, gaps: string[], requiredSkills: string[]): TeamMatchDTO {
  const candSkillNames = candidate.skills.map((s) => s.name);
  const fillsGaps = gaps.filter((g) => candSkillNames.includes(g));
  const overCoverage = requiredSkills.filter((r) => candSkillNames.includes(r)).length;
  const complementarity = gaps.length ? fillsGaps.length / gaps.length : overCoverage > 0 ? 0.6 : 0.2;
  const tz = Math.min(1, candidate.tzOverlapHrs / 8);
  const lang = candidate.languages.includes("en") ? 1 : 0.6;
  const rel = candidate.reliability;
  const levelBoost = candidate.skills.reduce((acc, s) => acc + (fillsGaps.includes(s.name) ? s.level : 0), 0) / 25;

  const score = Math.min(
    0.99,
    Math.round((0.45 * complementarity + 0.15 * tz + 0.1 * lang + 0.15 * rel + 0.15 * Math.min(1, levelBoost)) * 100) / 100,
  );

  const explanation = fillsGaps.length
    ? `Covers ${fillsGaps.length}/${Math.max(1, gaps.length)} gap skills (${fillsGaps.join(", ")}) · ${candidate.tzOverlapHrs}h timezone overlap · ${candidate.hackathonsDone} hackathons shipped.`
    : `Broad overlap with required stack · ${candidate.tzOverlapHrs}h timezone overlap · reliability ${Math.round(rel * 100)}%.`;

  return {
    id: `mtch_${candidate.id}_${hash32(candidate.id + gaps.join(",")) % 9999}`,
    candidate,
    score,
    breakdown: {
      complementarity: Math.round(complementarity * 100) / 100,
      tzOverlap: Math.round(tz * 100) / 100,
      language: lang,
      reliability: rel,
    },
    fillsGaps,
    explanation,
    state: "pending",
  };
}

export function findMatches(input: {
  requiredSkills: string[];
  teamSkills: string[];
  limit?: number;
}): { gaps: string[]; matches: TeamMatchDTO[] } {
  const gaps = computeGaps(input.requiredSkills, input.teamSkills);
  const universe = candidateUniverse();
  const scored = universe
    .map((c) => scoreCandidate(c, gaps, input.requiredSkills))
    .filter((m) => m.breakdown.complementarity > 0.1 || gaps.length === 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, input.limit ?? 8);
  return { gaps, matches: scored };
}
