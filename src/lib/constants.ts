/** OmniHack Protocol — shared domain constants. */

export const TAG_TAXONOMY = [
  "ai-agents",
  "llm",
  "genai",
  "rust",
  "solana",
  "solidity",
  "web3",
  "defi",
  "depin",
  "zk-proofs",
  "substrate",
  "wasm",
  "react",
  "nextjs",
  "python",
  "ml",
  "computer-vision",
  "robotics",
  "iot",
  "fintech",
  "healthtech",
  "climatetech",
  "edtech",
  "gaming",
  "ar-vr",
  "security",
  "devtooling",
  "open-source",
  "mobile",
  "data-engineering",
  "cloud",
] as const;

export const TAG_SYNONYMS: Record<string, string> = {
  "artificial intelligence": "genai",
  agents: "ai-agents",
  "ai agents": "ai-agents",
  agentic: "ai-agents",
  gpt: "llm",
  "large language models": "llm",
  ethereum: "solidity",
  evm: "solidity",
  "smart contracts": "solidity",
  crypto: "web3",
  blockchain: "web3",
  "zero knowledge": "zk-proofs",
  zkp: "zk-proofs",
  polkadot: "substrate",
  machinelearning: "ml",
  "machine learning": "ml",
  "deep learning": "ml",
  cv: "computer-vision",
  frontend: "react",
  webdev: "react",
  cybersecurity: "security",
  infosec: "security",
  climate: "climatetech",
  health: "healthtech",
  finance: "fintech",
  hardware: "iot",
};

export const PIPELINE_STATES = [
  { id: "interested", label: "Interested", color: "#4ce3f3" },
  { id: "applied", label: "Applied", color: "#8b7cf6" },
  { id: "team-formed", label: "Team Formed", color: "#f3c44c" },
  { id: "building", label: "Building", color: "#b6f34c" },
  { id: "submitted", label: "Submitted", color: "#5eead4" },
  { id: "judged", label: "Judged", color: "#8b94a7" },
] as const;

export type PipelineState = (typeof PIPELINE_STATES)[number]["id"];

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: "Beginner",
  2: "Intermediate",
  3: "Advanced",
  4: "Elite",
};

export const MODE_LABELS: Record<string, string> = {
  online: "Online",
  hybrid: "Hybrid",
  in_person: "In-person",
};

export const FEATURES = [
  { code: "FEAT-01", name: "Autonomous Ingestion Engine", route: "/pulse" },
  { code: "FEAT-02", name: "Master Command Dashboard", route: "/feed" },
  { code: "FEAT-03", name: "WhatsApp Integration", route: "/whatsapp" },
  { code: "FEAT-04", name: "AI Team Matchmaker", route: "/teams" },
  { code: "FEAT-05", name: "Edge Score Engine", route: "/feed" },
  { code: "FEAT-06", name: "Idea & MVP Generator", route: "/feed" },
  { code: "FEAT-07", name: "Submission Readiness Copilot", route: "/pipeline" },
  { code: "FEAT-08", name: "Time Intelligence", route: "/api/calendar.ics" },
  { code: "FEAT-09", name: "Builder Passport", route: "/passport" },
  { code: "FEAT-10", name: "Prize Payout Tracker", route: "/payouts" },
  { code: "FEAT-11", name: "Organizer Command Suite", route: "/organizer" },
  { code: "FEAT-12", name: "Integrity Shield", route: "/feed" },
  { code: "FEAT-13", name: "Live Event Pulse", route: "/pulse" },
  { code: "FEAT-14", name: "Open API Network", route: "/organizer" },
] as const;
