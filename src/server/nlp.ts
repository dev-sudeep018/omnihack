/**
 * NLP extraction pipeline (FEAT-01 / FEAT-12).
 * Deterministic-first extraction: currency→USD, dates→UTC, tag taxonomy
 * mapping, rules→checklist compilation, and trust-signal heuristics.
 * In production this cascades to an LLM with JSON-schema validation; here
 * the heuristic tier is fully implemented and LLM hooks are stubbed.
 */
import { TAG_SYNONYMS, TAG_TAXONOMY } from "@/lib/constants";
import type { ChecklistItem, TrustSignal } from "@/lib/types";
import { normalizeName } from "./util";

const FX_TO_USD: Record<string, number> = {
  USD: 1,
  USDC: 1,
  USDT: 1,
  EUR: 1.09,
  GBP: 1.27,
  INR: 0.012,
  JPY: 0.0067,
  ETH: 3400,
  SOL: 160,
};

export function moneyToUsd(amount: number, currency: string): number {
  const rate = FX_TO_USD[currency.toUpperCase()] ?? 1;
  return Math.round(amount * rate);
}

/** Extracts a prize pool in USD from free text. Returns 0 when not found. */
export function extractPrizePoolUsd(text: string): number {
  const patterns = [
    /\$\s?([\d,]+(?:\.\d+)?)\s?(k|m|million|thousand)?/i,
    /([\d,]+(?:\.\d+)?)\s?(k|m)?\s?(USD|USDC|USDT)/i,
    /([\d,]+(?:\.\d+)?)\s?(ETH|SOL|EUR|GBP|INR)/i,
    /€\s?([\d,]+(?:\.\d+)?)\s?(k|m)?/i,
    /₹\s?([\d,]+(?:\.\d+)?)\s?(k|m|lakh|crore)?/i,
  ];
  let best = 0;
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    let amount = parseFloat(m[1].replace(/,/g, ""));
    const mult = (m[2] || "").toLowerCase();
    if (mult === "k" || mult === "thousand") amount *= 1_000;
    if (mult === "m" || mult === "million") amount *= 1_000_000;
    if (mult === "lakh") amount *= 100_000;
    if (mult === "crore") amount *= 10_000_000;
    const currency = m[3] ?? (re.source.includes("€") ? "EUR" : re.source.includes("₹") ? "INR" : "USD");
    const usd = moneyToUsd(amount, currency);
    if (usd > best) best = usd;
  }
  return best;
}

/** Maps free-text topics onto the canonical skill taxonomy. */
export function extractTags(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const tag of TAG_TAXONOMY) {
    if (lower.includes(tag)) found.add(tag);
  }
  for (const [syn, tag] of Object.entries(TAG_SYNONYMS)) {
    if (lower.includes(syn)) found.add(tag);
  }
  return [...found].slice(0, 8);
}

/** Compiles hackathon rules text into a machine-checkable submission checklist. */
export function compileChecklist(text: string): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const lower = text.toLowerCase();

  const videoMatch = lower.match(/video[^.\n]{0,60}?(\d+)\s?(min|minute)/);
  items.push({
    item: videoMatch ? `Demo video ≤ ${videoMatch[1]} min` : "Demo video (length per rules)",
    status: "todo",
    severity: "blocking",
    detail: videoMatch ? `Rules require ≤ ${videoMatch[1]} minutes` : "Confirm required length",
  });

  items.push({
    item: "Public repository with LICENSE",
    status: "todo",
    severity: lower.includes("open source") || lower.includes("public repo") ? "blocking" : "recommended",
    detail: lower.includes("license") ? "LICENSE file explicitly required" : undefined,
  });

  items.push({ item: "Project description & README complete", status: "todo", severity: "blocking" });

  if (lower.includes("sponsor") || lower.includes("track")) {
    items.push({ item: "Sponsor / track API usage documented", status: "todo", severity: "recommended" });
  }
  if (lower.includes("team")) {
    items.push({ item: "All team members registered on platform", status: "todo", severity: "blocking" });
  }
  if (lower.includes("original") || lower.includes("new code") || lower.includes("built during")) {
    items.push({ item: "Code written during event window (originality)", status: "todo", severity: "blocking" });
  }
  items.push({ item: "Submission form submitted before deadline", status: "todo", severity: "blocking" });
  return items;
}

/** FEAT-12: heuristic trust scoring for a listing + organizer profile. */
export function computeTrust(input: {
  organizerReputation: number;
  overduePrizes: number;
  domainAgeDays: number;
  prizePoolUsd: number;
  hasVerifiedSponsors: boolean;
  payToEnter: boolean;
  communityReports: number;
}): { score: number; tier: string; signals: TrustSignal[] } {
  const signals: TrustSignal[] = [];
  let score = input.organizerReputation;

  if (input.overduePrizes > 0) {
    score -= Math.min(0.35, input.overduePrizes * 0.12);
    signals.push({
      type: "payout_history",
      detail: `${input.overduePrizes} overdue prize${input.overduePrizes > 1 ? "s" : ""} reported by winners`,
      severity: input.overduePrizes > 1 ? "critical" : "warn",
    });
  }
  if (input.domainAgeDays < 90) {
    score -= 0.18;
    signals.push({ type: "domain_age", detail: `Domain registered ${input.domainAgeDays} days ago`, severity: "warn" });
  }
  if (input.prizePoolUsd > 50000 && input.organizerReputation < 0.6) {
    score -= 0.2;
    signals.push({
      type: "prize_mismatch",
      detail: "Large prize pool vs. unproven organizer history",
      severity: "critical",
    });
  }
  if (input.payToEnter) {
    score -= 0.25;
    signals.push({ type: "pay_to_enter", detail: "Entry fee required with prize promises", severity: "critical" });
  }
  if (input.communityReports > 0) {
    score -= Math.min(0.2, input.communityReports * 0.05);
    signals.push({ type: "community_reports", detail: `${input.communityReports} user reports filed`, severity: "warn" });
  }
  if (input.hasVerifiedSponsors) {
    score += 0.05;
    signals.push({ type: "verified_sponsors", detail: "Sponsor identities cross-verified", severity: "info" });
  }

  score = Math.max(0.02, Math.min(1, score));
  const tier = score >= 0.8 ? "verified" : score >= 0.6 ? "neutral" : score >= 0.35 ? "caution" : "blocked";
  return { score: Math.round(score * 100) / 100, tier, signals };
}

export { normalizeName };
