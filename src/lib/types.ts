/** Shared DTO types exchanged between API routes and the UI. */

export interface PrizeDetail {
  place: string;
  amountUsd: number;
}

export interface TrustSignal {
  type: string;
  detail: string;
  severity: "info" | "warn" | "critical";
}

export interface EdgeScore {
  pWin: number;
  evUsd: number;
  competitionDensity: "low" | "medium" | "high";
  applicants: number;
  topFactors: string[];
  score: number; // 0-100 composite shown in UI
}

export interface ListingDTO {
  platformId: string;
  sourceUrl: string;
  applyUrl: string | null;
}

export interface RevisionDTO {
  id: number;
  revision: number;
  detectedAt: string;
  changes: { field: string; old: string; new: string; severity: "low" | "medium" | "high" }[];
}

export interface ChecklistItem {
  item: string;
  status: "pass" | "warn" | "fail" | "todo";
  detail?: string;
  severity: "blocking" | "recommended";
}

export interface HackathonDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  submissionDeadline: string;
  tzSource: string;
  mode: string;
  regions: string[];
  teamSizeMin: number;
  teamSizeMax: number;
  prizePoolUsd: number;
  prizes: PrizeDetail[];
  tags: string[];
  sponsors: string[];
  difficulty: number;
  trustScore: number;
  trustTier: string;
  trustSignals: TrustSignal[];
  status: string;
  organizer: string | null;
  applicants: number;
  listings: ListingDTO[];
  edge: EdgeScore | null;
  checklist: ChecklistItem[];
  revision: number;
  trackedState: string | null;
}

export interface FeedQuery {
  q?: string;
  tags?: string[];
  prizeMin?: number;
  deadlineBefore?: string;
  region?: string;
  teamSizeMin?: number;
  difficulty?: number;
  sponsor?: string;
  mode?: string;
  sort?: "edge" | "deadline" | "prize" | "newest";
  hideBlocked?: boolean;
}

export interface TeamCandidate {
  id: string;
  display: string;
  initials: string;
  skills: { name: string; level: number }[];
  timezone: string;
  tzOverlapHrs: number;
  languages: string[];
  reliability: number;
  hackathonsDone: number;
}

export interface TeamMatchDTO {
  id: string;
  candidate: TeamCandidate;
  score: number;
  breakdown: {
    complementarity: number;
    tzOverlap: number;
    language: number;
    reliability: number;
  };
  fillsGaps: string[];
  explanation: string;
  state: string;
}

export interface IdeaPitch {
  id: string;
  title: string;
  hook: string;
  description: string;
  targetTracks: string[];
  criteriaAlignment: number;
  mvpStack: string[];
  architecture: string[];
  tasks48h: { hour: number; task: string; owner: string }[];
}

export interface ReadinessReport {
  hackathonId: string;
  readinessScore: number;
  checklist: ChecklistItem[];
  generatedAt: string;
}

export interface WaButton {
  id: string;
  title: string;
}

export interface WaMessage {
  id: string;
  from: "user" | "bot";
  kind: "text" | "interactive" | "list" | "template";
  body: string;
  header?: string;
  footer?: string;
  buttons?: WaButton[];
  listItems?: { id: string; title: string; description: string }[];
  ts: string;
}
