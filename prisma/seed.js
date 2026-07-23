/* OmniHack Protocol — deterministic seed.
 * Creates the canonical hackathon graph: platforms, organizers, hackathons
 * (with cross-platform duplicate listings pre-merged by the dedup engine),
 * revisions (Live Pulse), and the demo user's passport/payout history.
 */
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

const DAY = 86400000;
const now = Date.now();
const inDays = (n, hourUtc = 23) => {
  const d = new Date(now + n * DAY);
  d.setUTCHours(hourUtc, 59, 0, 0);
  return d;
};
const ago = (n) => new Date(now - n * DAY);

const CHECKLIST = (videoMin = 3, sponsor) => [
  { item: `Demo video ≤ ${videoMin} min`, status: "todo", severity: "blocking" },
  { item: "Public repository with LICENSE", status: "todo", severity: "blocking" },
  { item: "Project description & README complete", status: "todo", severity: "blocking" },
  ...(sponsor ? [{ item: "Sponsor / track API usage documented", status: "todo", severity: "recommended" }] : []),
  { item: "All team members registered on platform", status: "todo", severity: "blocking" },
  { item: "Code written during event window (originality)", status: "todo", severity: "blocking" },
  { item: "Submission form submitted before deadline", status: "todo", severity: "blocking" },
];

const PLATFORMS = [
  { id: "devpost", kind: "html", baseUrl: "https://devpost.com", reliability: 0.95, cadenceSec: 900 },
  { id: "devfolio", kind: "api", baseUrl: "https://devfolio.co", reliability: 0.94, cadenceSec: 900 },
  { id: "unstop", kind: "html", baseUrl: "https://unstop.com", reliability: 0.9, cadenceSec: 1800 },
  { id: "mlh", kind: "api", baseUrl: "https://mlh.io", reliability: 0.96, cadenceSec: 3600 },
  { id: "hackerearth", kind: "html", baseUrl: "https://www.hackerearth.com", reliability: 0.88, cadenceSec: 1800 },
  { id: "dorahacks", kind: "api", baseUrl: "https://dorahacks.io", reliability: 0.92, cadenceSec: 900 },
  { id: "taikai", kind: "api", baseUrl: "https://taikai.network", reliability: 0.91, cadenceSec: 1800 },
  { id: "kaggle", kind: "api", baseUrl: "https://www.kaggle.com", reliability: 0.95, cadenceSec: 3600 },
  { id: "github", kind: "api", baseUrl: "https://github.com/topics/hackathon", reliability: 0.9, cadenceSec: 3600 },
  { id: "twitter", kind: "social", baseUrl: "https://x.com", reliability: 0.72, cadenceSec: 300 },
  { id: "reddit", kind: "rss", baseUrl: "https://www.reddit.com/r/hackathons", reliability: 0.7, cadenceSec: 1800 },
];

const ORGANIZERS = [
  { name: "ETHGlobal", domain: "ethglobal.com", payoutSlaDays: 21, overduePrizes: 0, reputation: 0.97, partnerTier: "verified" },
  { name: "MLH", domain: "mlh.io", payoutSlaDays: 14, overduePrizes: 0, reputation: 0.96, partnerTier: "verified" },
  { name: "Dora Factory", domain: "dorafactory.org", payoutSlaDays: 30, overduePrizes: 0, reputation: 0.9, partnerTier: "partner" },
  { name: "Solana Foundation", domain: "solana.org", payoutSlaDays: 25, overduePrizes: 0, reputation: 0.95, partnerTier: "verified" },
  { name: "TechNova Labs", domain: "technova.dev", payoutSlaDays: 30, overduePrizes: 0, reputation: 0.86, partnerTier: "partner" },
  { name: "Google DeepMind", domain: "deepmind.google", payoutSlaDays: 30, overduePrizes: 0, reputation: 0.96, partnerTier: "verified" },
  { name: "Polygon Labs", domain: "polygon.technology", payoutSlaDays: 28, overduePrizes: 1, reputation: 0.88, partnerTier: "partner" },
  { name: "HackZone Events", domain: "hackzone-events.io", payoutSlaDays: 45, overduePrizes: 2, reputation: 0.55, partnerTier: "none" },
  { name: "CryptoRiches Global", domain: "cryptoriches-global.xyz", payoutSlaDays: 90, overduePrizes: 4, reputation: 0.3, partnerTier: "none" },
  { name: "University of Antarctica CS", domain: "uant.ac", payoutSlaDays: 20, overduePrizes: 0, reputation: 0.84, partnerTier: "partner" },
];

/** Canonical hackathons. `listings` = cross-platform copies (dedup output). */
const HACKATHONS = [
  {
    slug: "agentic-ai-global",
    title: "Agentic AI Global Hackathon",
    description:
      "Build autonomous agents that plan, tool-call, and ship real work. Tracks: agent orchestration, computer-use, evals & guardrails. Sponsored bounties for best use of tool-use APIs. Demo video ≤ 3 min. Public repo with LICENSE required. All team members must register. Code must be written during the event window.",
    days: { start: 8, end: 10, deadline: 10 },
    mode: "online",
    prize: 250000,
    prizes: [
      { place: "1st", amountUsd: 50000 },
      { place: "2nd", amountUsd: 25000 },
      { place: "Agent Track", amountUsd: 20000 },
    ],
    tags: ["ai-agents", "llm", "python", "devtooling"],
    sponsors: ["Anthropic", "Coinbase", "Vercel"],
    organizer: "ETHGlobal",
    difficulty: 3,
    teamMax: 5,
    listings: ["devpost", "dorahacks", "twitter"],
    regions: ["GLOBAL"],
  },
  {
    slug: "solana-alpine-sprint",
    title: "Solana Alpine Sprint",
    description:
      "48-hour online sprint for high-throughput Solana apps: DePIN, payments, consumer. Anchor + Rust track with基金会 grants for winners. Demo video ≤ 4 min. Teams up to 4.",
    days: { start: 3, end: 5, deadline: 5 },
    mode: "online",
    prize: 120000,
    prizes: [
      { place: "Grand", amountUsd: 40000 },
      { place: "DePIN Track", amountUsd: 20000 },
    ],
    tags: ["solana", "rust", "depin", "web3"],
    sponsors: ["Solana Foundation", "Helius"],
    organizer: "Solana Foundation",
    difficulty: 4,
    teamMax: 4,
    listings: ["dorahacks", "taikai"],
    regions: ["GLOBAL"],
  },
  {
    slug: "rust-wasm-frontiers",
    title: "Rust & WASM Frontiers",
    description:
      "Push Rust to the browser edge: WASM modules, edge compute, game engines in the tab. Beginner-friendly workshops plus an elite systems track. Video ≤ 3 min, public repo required.",
    days: { start: 14, end: 16, deadline: 16 },
    mode: "hybrid",
    prize: 45000,
    prizes: [{ place: "1st", amountUsd: 15000 }],
    tags: ["rust", "wasm", "devtooling", "gaming"],
    sponsors: ["Cloudflare", "Mozilla"],
    organizer: "TechNova Labs",
    difficulty: 3,
    teamMax: 4,
    listings: ["devpost", "github", "reddit"],
    regions: ["GLOBAL"],
  },
  {
    slug: "mlh-dataverse",
    title: "MLH Dataverse Hack",
    description:
      "A weekend of data engineering and ML storytelling. Beginner friendly: mentors, starter kits, and a beginner-only prize tier. Teams up to 4. Video ≤ 2 min.",
    days: { start: 2, end: 3, deadline: 3 },
    mode: "online",
    prize: 18000,
    prizes: [{ place: "1st", amountUsd: 5000 }],
    tags: ["ml", "data-engineering", "python"],
    sponsors: ["MLH", "Databricks"],
    organizer: "MLH",
    difficulty: 1,
    teamMax: 4,
    listings: ["mlh", "devpost"],
    regions: ["GLOBAL"],
  },
  {
    slug: "zk-bangalore",
    title: "ZK Bangalore",
    description:
      "Zero-knowledge everything: circom circuits, zkLogin, private voting, proof markets. In-person + online hybrid in Bengaluru. Strong sponsor presence from ZK foundations. Video ≤ 3 min.",
    days: { start: 21, end: 23, deadline: 23 },
    mode: "hybrid",
    prize: 85000,
    prizes: [
      { place: "1st", amountUsd: 25000 },
      { place: "Privacy Track", amountUsd: 15000 },
    ],
    tags: ["zk-proofs", "solidity", "rust", "web3"],
    sponsors: ["Polygon", "Aztec", "Scroll"],
    organizer: "Polygon Labs",
    difficulty: 4,
    teamMax: 5,
    listings: ["devfolio", "dorahacks", "taikai"],
    regions: ["GLOBAL", "IN"],
  },
  {
    slug: "gemini-multimodal-jam",
    title: "Gemini Multimodal Jam",
    description:
      "One week to build with long-context multimodal models: video understanding, cross-modal search, agentic workflows. Kaggle-style leaderboard for the eval track. Video ≤ 3 min.",
    days: { start: 6, end: 13, deadline: 13 },
    mode: "online",
    prize: 200000,
    prizes: [
      { place: "1st", amountUsd: 60000 },
      { place: "Eval Track", amountUsd: 30000 },
    ],
    tags: ["genai", "llm", "computer-vision", "ml"],
    sponsors: ["Google DeepMind", "Kaggle"],
    organizer: "Google DeepMind",
    difficulty: 3,
    teamMax: 5,
    listings: ["kaggle", "devpost", "twitter"],
    regions: ["GLOBAL"],
  },
  {
    slug: "climate-rails",
    title: "Climate Rails Hackathon",
    description:
      "Grid-scale software: EV routing, carbon accounting that doesn't lie, grid-flex APIs. Partner NGOs provide real datasets. Teams up to 5. Video ≤ 3 min, public repo with LICENSE.",
    days: { start: 30, end: 32, deadline: 32 },
    mode: "online",
    prize: 60000,
    prizes: [{ place: "Grand", amountUsd: 20000 }],
    tags: ["climatetech", "data-engineering", "python", "react"],
    sponsors: ["Stripe Climate", "Watershed"],
    organizer: "TechNova Labs",
    difficulty: 2,
    teamMax: 5,
    listings: ["devpost", "unstop"],
    regions: ["GLOBAL"],
  },
  {
    slug: "healthhack-latam",
    title: "HealthHack LATAM",
    description:
      "Hackathon en español y portugués: triage digital, telemedicina rural, interoperabilidad FHIR. Premios en USD. Video ≤ 3 min. Equipos hasta 5 personas.",
    days: { start: 17, end: 19, deadline: 19 },
    mode: "online",
    prize: 30000,
    prizes: [{ place: "1°", amountUsd: 10000 }],
    tags: ["healthtech", "mobile", "react", "python"],
    sponsors: ["Hospital Innova", "AWS"],
    organizer: "TechNova Labs",
    difficulty: 2,
    teamMax: 5,
    listings: ["devpost", "taikai", "reddit"],
    regions: ["GLOBAL"],
    lang: "es",
  },
  {
    slug: "defi-security-gauntlet",
    title: "DeFi Security Gauntlet",
    description:
      "Audit, break, and harden: a competitive security hackathon with live CTF-style contract targets and a formal-verification track. Video ≤ 3 min. Elite difficulty.",
    days: { start: 24, end: 26, deadline: 26 },
    mode: "online",
    prize: 150000,
    prizes: [
      { place: "1st", amountUsd: 40000 },
      { place: "Best Audit", amountUsd: 20000 },
    ],
    tags: ["security", "solidity", "defi", "rust"],
    sponsors: ["Trail of Bits", "Uniswap Foundation"],
    organizer: "Dora Factory",
    difficulty: 4,
    teamMax: 3,
    listings: ["dorahacks", "github"],
    regions: ["GLOBAL"],
  },
  {
    slug: "ocean-blue-tokyo",
    title: "Ocean Blue Tokyo",
    description:
      "海洋プラスチック追跡、漁業データ、沿岸IoTセンサーのためのハッカソン。English tracks available. In-person in Tokyo with online rooms. Video ≤ 3 min.",
    days: { start: 38, end: 40, deadline: 40 },
    mode: "hybrid",
    prize: 40000,
    prizes: [{ place: "1st", amountUsd: 12000 }],
    tags: ["iot", "climatetech", "data-engineering", "mobile"],
    sponsors: ["Sony CSL", "JAMSTEC"],
    organizer: "University of Antarctica CS",
    difficulty: 2,
    teamMax: 4,
    listings: ["devpost", "hackerearth"],
    regions: ["GLOBAL", "JP"],
    lang: "ja",
  },
  {
    slug: "react-server-components-deepdive",
    title: "RSC Deepdive",
    description:
      "A devtooling weekend on React Server Components: build the profiler, cache inspector, or streaming debugger the ecosystem is missing. Small prizes, massive clout. Video ≤ 2 min.",
    days: { start: 11, end: 12, deadline: 12 },
    mode: "online",
    prize: 8000,
    prizes: [{ place: "Best Tool", amountUsd: 4000 }],
    tags: ["react", "nextjs", "devtooling"],
    sponsors: ["Vercel"],
    organizer: "TechNova Labs",
    difficulty: 3,
    teamMax: 2,
    listings: ["github", "devpost", "twitter"],
    regions: ["GLOBAL"],
  },
  {
    slug: "fintech-sandbox-africa",
    title: "Fintech Sandbox Africa",
    description:
      "Mobile money rails, agent banking UX, offline-first ledgers. Telco partners provide sandbox SIMs and APIs. Video ≤ 3 min. Teams up to 5.",
    days: { start: 27, end: 29, deadline: 29 },
    mode: "online",
    prize: 55000,
    prizes: [{ place: "Grand", amountUsd: 18000 }],
    tags: ["fintech", "mobile", "security"],
    sponsors: ["Flutterwave", "MTN"],
    organizer: "TechNova Labs",
    difficulty: 2,
    teamMax: 5,
    listings: ["unstop", "hackerearth", "devpost"],
    regions: ["GLOBAL"],
  },
  {
    slug: "ar-city-builder",
    title: "AR City Builder Jam",
    description:
      "Persistent multi-user AR in public space: geospatial anchors, occlusion, and city-scale gameplay. Unity + WebXR tracks. Video ≤ 4 min.",
    days: { start: 45, end: 47, deadline: 47 },
    mode: "online",
    prize: 70000,
    prizes: [{ place: "1st", amountUsd: 20000 }],
    tags: ["ar-vr", "gaming", "mobile"],
    sponsors: ["Niantic", "Snap"],
    organizer: "Dora Factory",
    difficulty: 3,
    teamMax: 4,
    listings: ["taikai", "devpost"],
    regions: ["GLOBAL"],
  },
  {
    slug: "open-source-olympics",
    title: "Open Source Olympics",
    description:
      "Two weeks, one rule: everything merged upstream. Points for accepted PRs across a curated repo list; maintainers judge impact, not diff size. No video — your commits are the demo.",
    days: { start: 20, end: 34, deadline: 34 },
    mode: "online",
    prize: 25000,
    prizes: [{ place: "Gold", amountUsd: 8000 }],
    tags: ["open-source", "devtooling", "rust", "python"],
    sponsors: ["GitHub", "Open Collective"],
    organizer: "Dora Factory",
    difficulty: 2,
    teamMax: 3,
    listings: ["github", "reddit", "devpost"],
    regions: ["GLOBAL"],
  },
  {
    slug: "edge-robotics-cup",
    title: "Edge Robotics Cup",
    description:
      "Sim-to-real robotics: navigation stacks in simulation, judged on transfer to reference hardware kits shipped to finalists. Hybrid finals in Berlin. Video ≤ 5 min.",
    days: { start: 52, end: 60, deadline: 60 },
    mode: "hybrid",
    prize: 90000,
    prizes: [{ place: "Champion", amountUsd: 30000 }],
    tags: ["robotics", "computer-vision", "ml", "rust"],
    sponsors: ["NVIDIA", "Siemens"],
    organizer: "MLH",
    difficulty: 4,
    teamMax: 5,
    listings: ["mlh", "hackerearth"],
    regions: ["GLOBAL"],
  },
  {
    slug: "hackzone-mega-blast",
    title: "HackZone Mega Blast",
    description:
      "BIGGEST HACKATHON EVER!!! Win up to $500,000!!! Register your team and pay a small $25 verification fee per member. Rules TBD. Sponsors TBA. Video requirements TBD.",
    days: { start: 18, end: 19, deadline: 19 },
    mode: "online",
    prize: 500000,
    prizes: [{ place: "Winner", amountUsd: 250000 }],
    tags: ["web3", "gaming"],
    sponsors: ["TBA"],
    organizer: "CryptoRiches Global",
    difficulty: 1,
    teamMax: 6,
    listings: ["unstop", "twitter", "reddit"],
    regions: ["GLOBAL"],
    trustOverride: { score: 0.22, tier: "blocked", signals: [
      { type: "pay_to_enter", detail: "Entry fee required with prize promises", severity: "critical" },
      { type: "payout_history", detail: "4 overdue prizes reported by winners (190+ days)", severity: "critical" },
      { type: "prize_mismatch", detail: "$500k pool vs. unverifiable organizer history", severity: "critical" },
      { type: "domain_age", detail: "Domain registered 21 days ago", severity: "warn" },
    ] },
  },
  {
    slug: "hackzone-summer-open",
    title: "HackZone Summer Open",
    description:
      "Generalist online hackathon. Prizes listed as 'up to $20k' — previous edition winners report long payout delays. Video ≤ 3 min.",
    days: { start: 15, end: 17, deadline: 17 },
    mode: "online",
    prize: 20000,
    prizes: [{ place: "1st", amountUsd: 8000 }],
    tags: ["react", "python", "gaming"],
    sponsors: ["TBA"],
    organizer: "HackZone Events",
    difficulty: 1,
    teamMax: 4,
    listings: ["unstop", "hackerearth"],
    regions: ["GLOBAL"],
    trustOverride: { score: 0.48, tier: "caution", signals: [
      { type: "payout_history", detail: "2 overdue prizes reported by winners", severity: "warn" },
      { type: "community_reports", detail: "3 user reports filed in the last 90 days", severity: "warn" },
    ] },
  },
  {
    slug: "llm-eval-arena",
    title: "LLM Eval Arena",
    description:
      "Benchmarks are broken — build the harness that fixes them: adversarial eval generation, judge-model calibration, contamination detection. Kaggle leaderboard scoring. Video ≤ 3 min.",
    days: { start: 9, end: 16, deadline: 16 },
    mode: "online",
    prize: 75000,
    prizes: [{ place: "1st", amountUsd: 25000 }],
    tags: ["llm", "ml", "python", "data-engineering"],
    sponsors: ["Anthropic", "Weights & Biases"],
    organizer: "Google DeepMind",
    difficulty: 3,
    teamMax: 4,
    listings: ["kaggle", "devpost"],
    regions: ["GLOBAL"],
  },
  {
    slug: "substrate-parachain-pathways",
    title: "Parachain Pathways",
    description:
      "Build app-chains and XCM tooling in the Polkadot ecosystem. Runtime modules in Rust, frontends in TypeScript. Grants fast-track for top teams. Video ≤ 4 min.",
    days: { start: 33, end: 36, deadline: 36 },
    mode: "online",
    prize: 100000,
    prizes: [{ place: "1st", amountUsd: 30000 }],
    tags: ["substrate", "rust", "wasm", "web3"],
    sponsors: ["Web3 Foundation", "Parity"],
    organizer: "Dora Factory",
    difficulty: 4,
    teamMax: 5,
    listings: ["dorahacks", "taikai", "github"],
    regions: ["GLOBAL"],
  },
  {
    slug: "quantiq-qml-challenge",
    title: "QML Challenge",
    description:
      "Quantum machine learning on simulators and real QPUs: variational circuits for chemistry and finance datasets. Beginner track with provided notebooks. Video ≤ 3 min.",
    days: { start: 65, end: 70, deadline: 70 },
    mode: "online",
    prize: 50000,
    prizes: [{ place: "1st", amountUsd: 15000 }],
    tags: ["ml", "python", "data-engineering"],
    sponsors: ["IBM Quantum", "Qiskit"],
    organizer: "University of Antarctica CS",
    difficulty: 3,
    teamMax: 4,
    listings: ["hackerearth", "kaggle"],
    regions: ["GLOBAL"],
  },
];

/** Past events for the Builder Passport (FEAT-09) + payout history (FEAT-10). */
const HISTORY = [
  {
    slug: "eth-winter-forge",
    title: "ETH Winter Forge",
    description: "EVM tooling winter sprint — account abstraction, intents, and MEV-aware design.",
    days: { start: -160, end: -158, deadline: -158 },
    mode: "online",
    prize: 120000,
    prizes: [{ place: "1st", amountUsd: 30000 }],
    tags: ["solidity", "web3", "security"],
    sponsors: ["ETHGlobal"],
    organizer: "ETHGlobal",
    difficulty: 3,
    teamMax: 5,
    listings: ["devpost"],
    regions: ["GLOBAL"],
    result: { result: "winner", prizeUsd: 8000, project: "intent-pool", payout: { amount: 8000, currency: "USDC", chain: "base", status: "settled", daysToSettle: 18 } },
  },
  {
    slug: "rust-embedded-renaissance",
    title: "Rust Embedded Renaissance",
    description: "Bare-metal beauty: RTIC, embassy, and sensor fusion on constrained boards.",
    days: { start: -95, end: -93, deadline: -93 },
    mode: "online",
    prize: 30000,
    prizes: [{ place: "1st", amountUsd: 10000 }],
    tags: ["rust", "iot", "wasm"],
    sponsors: ["Ferrous Systems"],
    organizer: "TechNova Labs",
    difficulty: 3,
    teamMax: 3,
    listings: ["github", "devpost"],
    regions: ["GLOBAL"],
    result: { result: "finalist", prizeUsd: 0, project: "soil-sense", payout: null },
  },
  {
    slug: "agents-unleashed-spring",
    title: "Agents Unleashed: Spring",
    description: "First edition of the agentic hackathon series — browser agents and tool ecosystems.",
    days: { start: -40, end: -38, deadline: -38 },
    mode: "online",
    prize: 90000,
    prizes: [{ place: "1st", amountUsd: 25000 }],
    tags: ["ai-agents", "llm", "python"],
    sponsors: ["Anthropic"],
    organizer: "ETHGlobal",
    difficulty: 3,
    teamMax: 4,
    listings: ["devpost", "dorahacks"],
    regions: ["GLOBAL"],
    result: { result: "winner", prizeUsd: 5000, project: "tab-shepherd", payout: { amount: 5000, currency: "USDC", chain: "base", status: "pending", daysToSettle: null } },
  },
  {
    slug: "hackzone-winter-classic",
    title: "HackZone Winter Classic",
    description: "Generalist winter hackathon from HackZone Events.",
    days: { start: -210, end: -208, deadline: -208 },
    mode: "online",
    prize: 15000,
    prizes: [{ place: "1st", amountUsd: 5000 }],
    tags: ["react", "python"],
    sponsors: ["TBA"],
    organizer: "HackZone Events",
    difficulty: 1,
    teamMax: 4,
    listings: ["unstop"],
    regions: ["GLOBAL"],
    result: { result: "winner", prizeUsd: 3000, project: "form-forge", payout: { amount: 3000, currency: "USD", chain: null, status: "overdue", daysToSettle: null } },
  },
];

function buildRevisions(slug, deadline) {
  if (slug === "agentic-ai-global") {
    return [
      { revision: 2, detectedAt: ago(2), changes: [{ field: "prize_pool", old: "$200,000", new: "$250,000", severity: "high" }] },
      { revision: 3, detectedAt: ago(1), changes: [{ field: "judges", old: "TBA", new: "S. Amodei, B. Armstrong (announced)", severity: "medium" }] },
    ];
  }
  if (slug === "solana-alpine-sprint") {
    return [
      { revision: 2, detectedAt: ago(1), changes: [{ field: "submission_deadline", old: new Date(deadline.getTime() - 2 * DAY).toISOString(), new: deadline.toISOString(), severity: "high" }] },
    ];
  }
  if (slug === "zk-bangalore") {
    return [
      { revision: 2, detectedAt: ago(3), changes: [{ field: "rules", old: "Teams up to 4", new: "Teams up to 5", severity: "medium" }] },
    ];
  }
  return [];
}

async function main() {
  console.log("Seeding OmniHack Protocol…");

  await db.payout.deleteMany();
  await db.submission.deleteMany();
  await db.wallet.deleteMany();
  await db.notification.deleteMany();
  await db.trackedHackathon.deleteMany();
  await db.teamMatch.deleteMany();
  await db.team.deleteMany();
  await db.revision.deleteMany();
  await db.listing.deleteMany();
  await db.hackathon.deleteMany();
  await db.organizer.deleteMany();
  await db.platform.deleteMany();
  await db.alertRule.deleteMany();
  await db.apiKey.deleteMany();
  await db.user.deleteMany();

  for (const p of PLATFORMS) {
    await db.platform.create({ data: { ...p, lastSuccessAt: new Date(now - p.cadenceSec * 1000) } });
  }

  const organizerIds = {};
  for (const o of ORGANIZERS) {
    const rec = await db.organizer.create({ data: o });
    organizerIds[o.name] = rec.id;
  }

  const createHackathon = async (h, status) => {
    const startsAt = inDays(h.days.start, 0);
    const endsAt = inDays(h.days.end, 23);
    const deadline = inDays(h.days.deadline);
    const trust = h.trustOverride ?? {
      score: Math.min(0.99, (ORGANIZERS.find((o) => o.name === h.organizer)?.reputation ?? 0.85) + 0.03),
      tier: "verified",
      signals: [{ type: "verified_sponsors", detail: "Sponsor identities cross-verified", severity: "info" }],
    };
    const applicants = Math.round(150 + (Math.log10(Math.max(100, h.prize)) * 380) * (h.mode === "online" ? 1.35 : 0.9));
    const rec = await db.hackathon.create({
      data: {
        slug: h.slug,
        title: h.title,
        normName: h.title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim(),
        description: h.description,
        lang: h.lang ?? "en",
        startsAt,
        endsAt,
        submissionDeadline: deadline,
        tzSource: h.mode === "hybrid" ? "America/Los_Angeles" : "UTC",
        mode: h.mode,
        regionsJson: JSON.stringify(h.regions),
        teamSizeMin: 1,
        teamSizeMax: h.teamMax,
        prizePoolUsd: h.prize,
        prizesJson: JSON.stringify(h.prizes),
        tagsJson: JSON.stringify(h.tags),
        sponsorsJson: JSON.stringify(h.sponsors),
        difficulty: h.difficulty,
        trustScore: trust.score,
        trustTier: trust.tier,
        trustSignalsJson: JSON.stringify(trust.signals),
        status,
        applicants,
        checklistJson: JSON.stringify(CHECKLIST(h.slug.includes("mlh") ? 2 : 3, h.sponsors[0])),
        organizerId: organizerIds[h.organizer],
        revision: 1 + buildRevisions(h.slug, deadline).length,
      },
    });
    for (const platformId of h.listings) {
      await db.listing.create({
        data: {
          hackathonId: rec.id,
          platformId,
          sourceUrl: `https://${platformId === "twitter" ? "x.com/i/status" : platformId + ".com/h"}/${h.slug}`,
          applyUrl: `https://${h.listings[0]}.com/h/${h.slug}/apply`,
          contentHash: `sha256:${Math.abs([...h.slug].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)).toString(16)}`,
        },
      });
    }
    for (const rev of buildRevisions(h.slug, deadline)) {
      await db.revision.create({
        data: { hackathonId: rec.id, revision: rev.revision, changesJson: JSON.stringify(rev.changes), detectedAt: rev.detectedAt },
      });
    }
    return rec;
  };

  for (const h of HACKATHONS) {
    const status = h.days.start <= 0 && h.days.end >= 0 ? "live" : "upcoming";
    await createHackathon(h, status);
  }
  const historyRecords = {};
  for (const h of HISTORY) {
    historyRecords[h.slug] = await createHackathon(h, "closed");
  }

  // Demo user — the identity behind the dashboard + WhatsApp surface.
  const user = await db.user.create({
    data: {
      email: "nova@omnihack.io",
      phone: "+919812345678",
      name: "Nova Chen",
      handle: "nova",
      country: "IN",
      timezone: "Asia/Kolkata",
      skillsJson: JSON.stringify(["rust", "python", "react", "llm", "ai-agents", "wasm"]),
      reliability: 0.86,
      whatsappOptIn: true,
    },
  });

  // Tracked pipeline (FEAT-02 kanban).
  const track = async (slug, state) => {
    const h = await db.hackathon.findUnique({ where: { slug } });
    if (h) await db.trackedHackathon.create({ data: { userId: user.id, hackathonId: h.id, pipelineState: state } });
  };
  await track("agentic-ai-global", "team-formed");
  await track("solana-alpine-sprint", "building");
  await track("rust-wasm-frontiers", "interested");
  await track("mlh-dataverse", "applied");
  await track("zk-bangalore", "interested");
  await track("gemini-multimodal-jam", "building");
  await track("llm-eval-arena", "submitted");

  // Builder Passport history (FEAT-09) + payouts (FEAT-10).
  for (const h of HISTORY) {
    const rec = historyRecords[h.slug];
    const sub = await db.submission.create({
      data: {
        hackathonId: rec.id,
        userId: user.id,
        projectUrl: `https://omnihack.io/p/nova/${h.result.project}`,
        repoUrl: `https://github.com/nova-builds/${h.result.project}`,
        result: h.result.result,
        prizeUsd: h.result.prizeUsd,
        credentialJwt: `vc.ed25519.${Buffer.from(h.slug + ":nova").toString("base64url")}.sig_ok`,
      },
    });
    if (h.result.payout) {
      const p = h.result.payout;
      const dueAt = new Date(rec.endsAt.getTime() + 30 * DAY);
      await db.payout.create({
        data: {
          submissionId: sub.id,
          amount: p.amount,
          currency: p.currency,
          chain: p.chain,
          txHash: p.chain ? `0x${Math.abs([...h.slug].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, 11)).toString(16).padStart(16, "0")}${"ab12".repeat(12)}` : null,
          status: p.status,
          dueAt,
          settledAt: p.status === "settled" ? new Date(rec.endsAt.getTime() + p.daysToSettle * DAY) : null,
        },
      });
    }
  }

  await db.wallet.create({
    data: { userId: user.id, chain: "base", address: "0x7a3F9c21Be04D5a8C6e1F2A9b3D4e5F60718293A" },
  });

  await db.alertRule.create({
    data: {
      userId: user.id,
      channel: "whatsapp",
      filterDsl: JSON.stringify({ tags: ["rust", "ai-agents", "llm"], prizeMin: 10000, mode: "online" }),
    },
  });

  await db.apiKey.create({
    data: { key: "ohk_demo_public_key_2026", owner: "Dev Community Bot", tier: "free", rateLimit: 100 },
  });

  // A forming team for FEAT-04 demos.
  const agentic = await db.hackathon.findUnique({ where: { slug: "agentic-ai-global" } });
  await db.team.create({
    data: {
      hackathonId: agentic.id,
      name: "Northstar Agents",
      needSkillsJson: JSON.stringify(["llm", "devtooling", "ui-design", "pitch"]),
      membersJson: JSON.stringify([{ name: "Nova Chen", skills: ["rust", "python", "react"] }]),
      maxSize: 4,
      status: "forming",
    },
  });

  const counts = {
    platforms: await db.platform.count(),
    organizers: await db.organizer.count(),
    hackathons: await db.hackathon.count(),
    listings: await db.listing.count(),
    revisions: await db.revision.count(),
    submissions: await db.submission.count(),
  };
  console.log("Seed complete:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
