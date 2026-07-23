"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ExternalLink } from "lucide-react";
import type { HackathonDTO } from "@/lib/types";
import { PIPELINE_STATES } from "@/lib/constants";
import { cn, fmtUsd, timeLeft } from "@/components/ui";
import { CountdownTimer } from "@/components/CountdownTimer";

interface Item {
  trackingId: string;
  pipelineState: string;
  hackathon: HackathonDTO;
}

export function KanbanBoard() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/pipeline");
    const json = await res.json();
    setItems(json.items ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const move = async (hackathonId: string, state: string) => {
    setItems((prev) => prev?.map((i) => (i.hackathon.id === hackathonId ? { ...i, pipelineState: state } : i)) ?? null);
    await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hackathonId, state }),
    });
  };

  if (!items) {
    return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-64 rounded-xl" />)}</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {PIPELINE_STATES.map((col) => {
        const colItems = items.filter((i) => i.pipelineState === col.id);
        return (
          <div
            key={col.id}
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.id); }}
            onDragLeave={() => setOverCol((c) => (c === col.id ? null : c))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId) move(dragId, col.id);
              setDragId(null);
              setOverCol(null);
            }}
            className={cn(
              "flex min-h-64 flex-col rounded-xl border p-2.5 transition-colors",
              overCol === col.id ? "border-neon/50 bg-neon/5" : "border-edge bg-abyss/50",
            )}
          >
            <div className="mb-2 flex items-center gap-2 px-1">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color }} />
              <span className="text-[12px] font-medium text-slate-200">{col.label}</span>
              <span className="ml-auto font-mono text-[10px] text-faint">{colItems.length}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {colItems.map((i) => {
                const h = i.hackathon;
                const tl = timeLeft(h.submissionDeadline, Date.now());
                return (
                  <motion.div
                    key={i.trackingId}
                    layout
                    draggable
                    onDragStart={() => setDragId(h.id)}
                    onDragEnd={() => { setDragId(null); setOverCol(null); }}
                    className={cn("kanban-card rounded-lg border border-edge bg-panel p-3 shadow-card", dragId === h.id && "opacity-40")}
                  >
                    <Link href={`/hackathons/${h.slug}`} className="group">
                      <div className="text-[12.5px] font-medium leading-4 text-slate-100 group-hover:text-neon">{h.title}</div>
                      <div className="mt-1 flex items-center justify-between text-[10.5px] text-mute">
                        <span>{fmtUsd(h.prizePoolUsd)}</span>
                        <span className={cn(tl.urgent && "text-amber")}>{tl.label}</span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between">
                        <CountdownTimer deadline={h.submissionDeadline} compact />
                        <ExternalLink size={10} className="text-faint" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
              {colItems.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-edge/70 p-3 text-center font-mono text-[10px] text-faint">
                  drop here
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
