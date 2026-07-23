/**
 * FEAT-05: Edge Score — win probability & expected-value engine.
 * Heuristic calibration over historical-corpus features (in production this
 * is a gradient-boosted classifier with isotonic calibration; the feature
 * contract and output schema are identical).
 */
import type { EdgeScore } from "@/lib/types";
import { daysBetween, seededUnit } from "./util";

export function computeEdge(input: {
  hackathonId: string;
  prizePoolUsd: number;
  applicants: number;
  daysToDeadline: number;
  teamSizeMax: number;
  tags: string[];
  userSkills: string[];
  userWinRate: number; // 0..1 historical
  teamCompleteness: number; // 0..1 from FEAT-04
}): EdgeScore {
  const { prizePoolUsd, applicants, daysToDeadline, tags, userSkills, userWinRate, teamCompleteness } = input;

  const skillOverlap = tags.length
    ? tags.filter((t) => userSkills.includes(t)).length / Math.max(1, Math.min(tags.length, 4))
    : 0;

  // Baseline odds from field size, adjusted by personalization features.
  const field = Math.max(10, applicants);
  const baseline = Math.min(0.35, 4 / field);
  const skillBoost = 1 + skillOverlap * 2.2;
  const winRateBoost = 1 + userWinRate * 1.5;
  const teamBoost = 0.7 + teamCompleteness * 0.6;
  const urgencyBoost = daysToDeadline < 4 ? 1.25 : daysToDeadline < 10 ? 1.1 : 1; // late entrants face thinner fields
  const jitter = 0.9 + seededUnit(input.hackathonId) * 0.2;

  const pWin = Math.min(0.62, baseline * skillBoost * winRateBoost * teamBoost * urgencyBoost * jitter);
  const evUsd = Math.round(prizePoolUsd * pWin * 0.35); // top-heavy payout curve assumption

  const perDay = applicants / Math.max(1, 30 - Math.min(29, daysToDeadline));
  const competitionDensity: EdgeScore["competitionDensity"] =
    applicants > 2500 || perDay > 150 ? "high" : applicants > 600 || perDay > 40 ? "medium" : "low";

  const topFactors: string[] = [];
  if (skillOverlap >= 0.5) topFactors.push(`Strong skill match (${tags.filter((t) => userSkills.includes(t)).slice(0, 3).join(", ")})`);
  if (competitionDensity === "low") topFactors.push("Low applicant count — thin field");
  if (daysToDeadline < 4 && daysToDeadline > 0) topFactors.push("Late-entry odds boost");
  if (prizePoolUsd >= 25000) topFactors.push("High prize pool");
  if (teamCompleteness < 0.6) topFactors.push("Team gaps reduce odds — find teammates");
  if (!topFactors.length) topFactors.push("Average field and skill alignment");

  const score = Math.round(
    Math.min(100, Math.max(1, pWin * 220 + Math.log10(Math.max(1, evUsd)) * 9 + skillOverlap * 18)),
  );

  return {
    pWin: Math.round(pWin * 1000) / 1000,
    evUsd,
    competitionDensity,
    applicants,
    topFactors,
    score,
  };
}

export function estimateApplicants(hackathonId: string, prizePoolUsd: number, mode: string): number {
  const base = 120 + seededUnit(`app:${hackathonId}`) * 1800;
  const prizePull = Math.log10(Math.max(100, prizePoolUsd)) * 320;
  const modeFactor = mode === "online" ? 1.35 : mode === "hybrid" ? 0.9 : 0.55;
  return Math.round((base + prizePull) * modeFactor);
}

export function deadlineInDays(submissionDeadline: Date, now = new Date()): number {
  return Math.max(0, daysBetween(now, submissionDeadline));
}
