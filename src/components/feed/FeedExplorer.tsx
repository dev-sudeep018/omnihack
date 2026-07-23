"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search } from "lucide-react";
import type { HackathonDTO } from "@/lib/types";
import { TAG_TAXONOMY } from "@/lib/constants";
import { cn } from "@/components/ui";
import { HackathonCard } from "@/components/HackathonCard";

const SORTS = [
  { id: "edge", label: "Edge Score" },
  { id: "deadline", label: "Deadline" },
  { id: "prize", label: "Prize Pool" },
  { id: "newest", label: "Recently Changed" },
] as const;

const PRIZE_STEPS = [
  { v: 0, label: "Any prize" },
  { v: 5000, label: "$5k+" },
  { v: 10000, label: "$10k+" },
  { v: 50000, label: "$50k+" },
  { v: 100000, label: "$100k+" },
];

const HOT_TAGS = ["ai-agents", "llm", "rust", "solana", "solidity", "web3", "zk-proofs", "react", "python", "ml", "climatetech", "security", "devtooling", "mobile"];

interface Filters {
  q: string;
  tags: string[];
  prizeMin: number;
  mode: string;
  difficulty: number;
  teamSizeMin: number;
  region: string;
  sponsor: string;
  sort: string;
  showBlocked: boolean;
}

const DEFAULT_FILTERS: Filters = {
  q: "",
  tags: [],
  prizeMin: 0,
  mode: "",
  difficulty: 0,
  teamSizeMin: 0,
  region: "",
  sponsor: "",
  sort: "edge",
  showBlocked: false,
};

export function FeedExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => ({
    ...DEFAULT_FILTERS,
    q: searchParams.get("q") ?? "",
    tags: searchParams.get("tags")?.split(",").filter(Boolean) ?? [],
  }));
  const [items, setItems] = useState<HackathonDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const nowMs = useMemo(() => Date.now(), []);

  const load = useCallback(async (f: Filters) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (f.q) sp.set("q", f.q);
      if (f.tags.length) sp.set("tags", f.tags.join(","));
      if (f.prizeMin) sp.set("prizeMin", String(f.prizeMin));
      if (f.mode) sp.set("mode", f.mode);
      if (f.difficulty) sp.set("difficulty", String(f.difficulty));
      if (f.teamSizeMin) sp.set("teamSizeMin", String(f.teamSizeMin));
      if (f.region) sp.set("region", f.region);
      if (f.sponsor) sp.set("sponsor", f.sponsor);
      sp.set("sort", f.sort);
      if (f.showBlocked) sp.set("showBlocked", "1");
      const res = await fetch(`/api/hackathons?${sp.toString()}`);
      const json = await res.json();
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(filters), 200);
    return () => clearTimeout(t);
  }, [filters, load]);

  const activeCount =
    filters.tags.length +
    (filters.prizeMin ? 1 : 0) +
    (filters.mode ? 1 : 0) +
    (filters.difficulty ? 1 : 0) +
    (filters.teamSizeMin ? 1 : 0) +
    (filters.region ? 1 : 0) +
    (filters.sponsor ? 1 : 0);

  const toggleTag = (t: string) =>
    setFilters((f) => ({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] }));

  return (
    <div className="flex gap-5">
      {/* FILTER RAIL */}
      {showFilters && (
        <aside className="hidden w-60 shrink-0 space-y-5 lg:block">
          <div className="glass sticky top-20 max-h-[calc(100vh-7rem)] space-y-5 overflow-y-auto rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
                <Filter size={11} /> Filters {activeCount > 0 && <span className="text-neon">({activeCount})</span>}
              </span>
              {activeCount > 0 && (
                <button onClick={() => setFilters(DEFAULT_FILTERS)} className="flex items-center gap-1 text-[11px] text-cyanx hover:underline">
                  <RotateCcw size={10} /> reset
                </button>
              )}
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Tech stack</div>
              <div className="flex flex-wrap gap-1.5">
                {HOT_TAGS.map((t) => (
                  <button
                    key={t}
                    onClick={() => toggleTag(t)}
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[11px] transition-all",
                      filters.tags.includes(t) ? "border-neon/50 bg-neon/15 text-neon" : "border-edge bg-abyss text-mute hover:text-slate-300",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Prize pool (USD)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {PRIZE_STEPS.map((p) => (
                  <button
                    key={p.v}
                    onClick={() => setFilters((f) => ({ ...f, prizeMin: p.v }))}
                    className={cn(
                      "rounded-md border px-1.5 py-1 text-[10px] transition-all",
                      filters.prizeMin === p.v ? "border-neon/50 bg-neon/15 text-neon" : "border-edge bg-abyss text-mute",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Mode</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[{ v: "", l: "Any" }, { v: "online", l: "Online" }, { v: "hybrid", l: "Hybrid" }].map((m) => (
                  <button
                    key={m.v}
                    onClick={() => setFilters((f) => ({ ...f, mode: m.v }))}
                    className={cn(
                      "rounded-md border px-1.5 py-1 text-[10px]",
                      filters.mode === m.v ? "border-cyanx/50 bg-cyanx/15 text-cyanx" : "border-edge bg-abyss text-mute",
                    )}
                  >
                    {m.l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Difficulty</div>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 1, 2, 3, 4].slice(0, 5).map((d) => (
                  <button
                    key={d}
                    onClick={() => setFilters((f) => ({ ...f, difficulty: d }))}
                    className={cn(
                      "rounded-md border px-1 py-1 text-[10px]",
                      filters.difficulty === d ? "border-vio/50 bg-vio/15 text-vio" : "border-edge bg-abyss text-mute",
                    )}
                  >
                    {d === 0 ? "Any" : ["", "Beg", "Int", "Adv", "Elite"][d]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Min team capacity</div>
              <input
                type="range" min={0} max={6} step={1} value={filters.teamSizeMin}
                onChange={(e) => setFilters((f) => ({ ...f, teamSizeMin: Number(e.target.value) }))}
                className="w-full accent-[#b6f34c]"
              />
              <div className="font-mono text-[10px] text-faint">{filters.teamSizeMin === 0 ? "any team size" : `fits teams of ${filters.teamSizeMin}+`}</div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-mute">Sponsor</div>
              <input
                value={filters.sponsor}
                onChange={(e) => setFilters((f) => ({ ...f, sponsor: e.target.value }))}
                placeholder="e.g. Anthropic"
                className="w-full rounded-lg border border-edge bg-abyss px-2.5 py-1.5 text-[12px] text-slate-200 outline-none placeholder:text-faint focus:border-line"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-mute">
              <input
                type="checkbox"
                checked={filters.showBlocked}
                onChange={(e) => setFilters((f) => ({ ...f, showBlocked: e.target.checked }))}
                className="accent-[#f36c4c]"
              />
              Show Integrity-Shield blocked listings
            </label>
          </div>
        </aside>
      )}

      {/* RESULTS */}
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-edge bg-abyss/70 px-3 py-2">
            <Search size={14} className="text-faint" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Search titles, sponsors, stacks… (try 'rust', 'Anthropic', 'agents')"
              className="w-full bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-faint"
            />
          </div>
          <button onClick={() => setShowFilters((s) => !s)} className="rounded-xl border border-edge bg-abyss p-2 text-mute hover:text-slate-200 lg:hidden">
            <Filter size={14} />
          </button>
        </div>

        <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {SORTS.map((s) => (
            <button
              key={s.id}
              onClick={() => setFilters((f) => ({ ...f, sort: s.id }))}
              className={cn(
                "whitespace-nowrap rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all",
                filters.sort === s.id ? "border-neon/50 bg-neon/15 text-neon" : "border-edge bg-abyss text-mute hover:text-slate-300",
              )}
            >
              {s.label}
            </button>
          ))}
          <span className="ml-auto whitespace-nowrap font-mono text-[10px] text-faint">
            {loading ? "scanning…" : `${items.length} canonical events`}
          </span>
        </div>

        <div className="grid gap-4">
          {loading && items.length === 0 && [0, 1, 2].map((i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
          {!loading && items.length === 0 && (
            <div className="glass rounded-2xl p-10 text-center">
              <div className="font-display text-lg text-slate-300">No canonical events match</div>
              <p className="mt-1 text-[13px] text-mute">Loosen the filters — or wait minutes for the next ingestion wave.</p>
            </div>
          )}
          {items.map((h, i) => (
            <HackathonCard key={h.id} h={h} nowMs={nowMs} index={i} onTrackChange={() => router.refresh()} />
          ))}
        </div>
      </div>
    </div>
  );
}

export { TAG_TAXONOMY };
