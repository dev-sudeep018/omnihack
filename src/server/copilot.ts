/**
 * FEAT-06 + FEAT-07: Idea & MVP architecture generator, and the submission
 * readiness copilot. Deterministic template engines seeded by the hackathon
 * corpus (RAG slot-in point for an LLM in production — output schema is final).
 */
import type { ChecklistItem, HackathonDTO, IdeaPitch, ReadinessReport } from "@/lib/types";
import { hash32, parseJson, seededUnit } from "./util";

const IDEA_PATTERNS: { title: string; hook: string; description: string }[] = [
  {
    title: "Proof-Relay",
    hook: "Verifiable milestone escrow for hackathon teams",
    description:
      "Teams lock sponsor bounties in milestone escrow; an agent verifies commits, demos, and CI runs against rubric criteria and releases payouts automatically. Directly weaponizes the payout-transparency pain point.",
  },
  {
    title: "Swarmline",
    hook: "Multi-agent incident response that writes its own postmortems",
    description:
      "A crew of specialized agents triages production incidents, correlates logs/metrics/traces, drafts the postmortem, and files the fix PR — with human approval gates at every irreversible step.",
  },
  {
    title: "Ghost Kitchen OS",
    hook: "Zero-waste inventory brain for cloud kitchens",
    description:
      "Demand forecasting + dynamic menu pricing that cuts food waste 30%. Computer-vision stock counting from shelf cameras; climate-impact dashboard turns savings into sponsor-ready ESG metrics.",
  },
  {
    title: "SIGNAL//CUT",
    hook: "Real-time deepfake detection layer for video calls",
    description:
      "On-device inference flags synthetic audio/video in live calls with a cryptographic provenance ledger. Privacy-first: no media ever leaves the device, only signed verdicts.",
  },
  {
    title: "Meridian Pay",
    hook: "Cross-border freelancer payroll that settles in seconds",
    description:
      "Stablecoin rails with fiat on/off ramps, automated tax withholding per jurisdiction, and an AI compliance copilot that explains every deduction in plain language.",
  },
  {
    title: "Backfill",
    hook: "Retroactive public-goods funding oracle",
    description:
      "Traces which open-source dependencies actually powered winning submissions, then routes sponsor prize fractions upstream to maintainers automatically.",
  },
  {
    title: "Triage//XR",
    hook: "AR overlay for first responders in low-connectivity zones",
    description:
      "Offline-first AR headset guidance for field triage: vitals capture, protocol walkthroughs, and mesh-network sync when connectivity returns. Edge-optimized models run fully on-device.",
  },
  {
    title: "Latent Lease",
    hook: "Rent your idle GPU by the minute, cryptographically verified",
    description:
      "A DePIN marketplace where consumer GPUs serve inference jobs with TEE-attested execution receipts and streaming micropayments.",
  },
];

const STACK_BY_TAG: Record<string, string[]> = {
  "ai-agents": ["Python", "LangGraph", "FastAPI", "Redis"],
  llm: ["TypeScript", "OpenAI SDK", "pgvector", "Vercel AI SDK"],
  genai: ["Python", "Diffusers", "FastAPI", "S3"],
  rust: ["Rust", "Axum", "Tokio", "SQLite"],
  solana: ["Anchor", "Rust", "TypeScript", "Solana web3.js"],
  solidity: ["Solidity", "Foundry", "Next.js", "wagmi"],
  web3: ["TypeScript", "viem", "Next.js", "IPFS"],
  "zk-proofs": ["Circom", "SnarkJS", "Solidity", "TypeScript"],
  substrate: ["Rust", "Substrate FRAME", "Polkadot.js"],
  react: ["React", "Vite", "Tailwind", "Node"],
  python: ["Python", "FastAPI", "Celery", "Postgres"],
  ml: ["Python", "PyTorch", "ONNX", "FastAPI"],
  "computer-vision": ["Python", "YOLOv8", "OpenCV", "EdgeTPU"],
  mobile: ["Expo", "React Native", "SQLite", "FCM"],
  fintech: ["TypeScript", "Plaid API", "Postgres", "Stripe"],
  climatetech: ["Python", "TimescaleDB", "Mapbox", "FastAPI"],
  gaming: ["Unity", "C#", "Photon", "WebGL"],
  security: ["Rust", "eBPF", "WASM", "Go"],
};

const ARCH_STEPS = [
  "Client (PWA) — offline-first shell, optimistic UI",
  "API gateway — typed REST + webhook intake",
  "Core service — domain logic, idempotent workers",
  "Data plane — Postgres system of record + Redis cache",
  "Agent/ML worker — async queue, human-approval gates",
  "Verifier — rubric/attestation checks, signed receipts",
  "Observability — OpenTelemetry traces, audit log",
];

export function generateIdeas(hackathon: HackathonDTO, teamSkills: string[], count = 3): IdeaPitch[] {
  const seedBase = `${hackathon.id}:ideas`;
  const shuffled = [...IDEA_PATTERNS].sort(
    (a, b) => seededUnit(seedBase + a.title) - seededUnit(seedBase + b.title),
  );

  const picked = shuffled.slice(0, count);
  return picked.map((pattern, i) => {
    const seed = `${seedBase}:${i}`;
    const targetTracks = hackathon.tags.slice(0, 3);
    const sponsorBonus = hackathon.sponsors.length ? 0.12 : 0;
    const alignment = Math.min(
      0.98,
      Math.round((0.55 + targetTracks.length * 0.08 + sponsorBonus + seededUnit(seed) * 0.2) * 100) / 100,
    );

    const stackSet = new Set<string>();
    for (const t of targetTracks) (STACK_BY_TAG[t] ?? []).forEach((s) => stackSet.add(s));
    for (const s of teamSkills.slice(0, 2)) (STACK_BY_TAG[s] ?? []).forEach((x) => stackSet.add(x));
    const mvpStack = [...stackSet].slice(0, 5);

    const owners = ["You", "Teammate A", "Teammate B", "Team"];
    const tasks48h = [
      { hour: 0, task: "Lock scope: one sentence + demo script for final judging", owner: "Team" },
      { hour: 2, task: "Repo scaffold, CI, deploy target, shared env", owner: owners[hash32(seed) % 3] },
      { hour: 5, task: "Core domain flow working end-to-end (ugly is fine)", owner: "You" },
      { hour: 12, task: "Sponsor/track API integration + instrumentation", owner: owners[(hash32(seed) + 1) % 3] },
      { hour: 20, task: "Verifier/receipt layer + demo data seeded", owner: owners[(hash32(seed) + 2) % 3] },
      { hour: 30, task: "UI polish pass on the golden path only", owner: "Team" },
      { hour: 40, task: "Record demo video (≤ limit), freeze features", owner: owners[(hash32(seed) + 2) % 3] },
      { hour: 46, task: "Run readiness copilot, fix blockers, submit early", owner: "Team" },
    ];

    return {
      id: `idea_${(hash32(seed) % 100000).toString(36)}`,
      title: pattern.title,
      hook: pattern.hook,
      description: pattern.description,
      targetTracks,
      criteriaAlignment: alignment,
      mvpStack,
      architecture: ARCH_STEPS.slice(0, 5 + Math.floor(seededUnit(seed + "a") * 3)),
      tasks48h,
    };
  });
}

/** FEAT-07: evaluates a team's artifacts against the compiled checklist. */
export function evaluateReadiness(
  hackathon: HackathonDTO,
  artifacts: { repoPublic?: boolean; hasLicense?: boolean; readmeComplete?: boolean; videoMinutes?: number; sponsorDoc?: boolean; formDrafted?: boolean },
): ReadinessReport {
  const compiled: ChecklistItem[] = hackathon.checklist.length
    ? hackathon.checklist
    : parseJson<ChecklistItem[]>("[]", []);

  const videoLimitMatch = compiled[0]?.item.match(/≤\s?(\d+)/);
  const videoLimit = videoLimitMatch ? parseInt(videoLimitMatch[1], 10) : 3;

  const evaluated = compiled.map((item) => {
    const label = item.item.toLowerCase();
    if (label.includes("video")) {
      const len = artifacts.videoMinutes ?? 0;
      return len === 0
        ? { ...item, status: "fail" as const, detail: "No demo video attached" }
        : len > videoLimit
          ? { ...item, status: "fail" as const, detail: `Current cut is ${len}:00 — limit ${videoLimit}:00` }
          : { ...item, status: "pass" as const, detail: `${len}:00 — within limit` };
    }
    if (label.includes("license") || label.includes("repository")) {
      if (artifacts.repoPublic === false) return { ...item, status: "fail" as const, detail: "Repository is private" };
      if (artifacts.hasLicense === false) return { ...item, status: "warn" as const, detail: "LICENSE file missing" };
      return { ...item, status: "pass" as const };
    }
    if (label.includes("readme") || label.includes("description")) {
      return artifacts.readmeComplete
        ? { ...item, status: "pass" as const }
        : { ...item, status: "fail" as const, detail: "README missing problem/demo/architecture sections" };
    }
    if (label.includes("sponsor") || label.includes("track")) {
      return artifacts.sponsorDoc
        ? { ...item, status: "pass" as const }
        : { ...item, status: "warn" as const, detail: `No documented usage of ${hackathon.sponsors[0] ?? "sponsor"} APIs` };
    }
    if (label.includes("form")) {
      return artifacts.formDrafted
        ? { ...item, status: "pass" as const }
        : { ...item, status: "todo" as const, detail: "Draft the submission form now — don't wait for the deadline" };
    }
    return { ...item, status: "pass" as const };
  });

  const blockingFails = evaluated.filter((i) => i.severity === "blocking" && i.status === "fail").length;
  const warns = evaluated.filter((i) => i.status === "warn").length;
  const todos = evaluated.filter((i) => i.status === "todo").length;
  const readinessScore = Math.max(0, Math.min(100, 100 - blockingFails * 25 - warns * 8 - todos * 10));

  return { hackathonId: hackathon.id, readinessScore, checklist: evaluated, generatedAt: new Date().toISOString() };
}
