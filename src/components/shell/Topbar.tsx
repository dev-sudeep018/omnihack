"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Play, CalendarClock } from "lucide-react";
import { cn } from "@/components/ui";

export function Topbar({ onPalette }: { onPalette: () => void }) {
  const router = useRouter();
  const [clock, setClock] = useState("");
  const [ingesting, setIngesting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(
        `${d.toLocaleTimeString("en-US", { hour12: false })} LOCAL · ${d.toISOString().slice(11, 19)} UTC`,
      );
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const runIngestion = async () => {
    setIngesting(true);
    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      const json = await res.json();
      setToast(
        `Ingestion run: ${json.fetched} payloads → ${json.created} new, ${json.merged} auto-merged, ${json.arbitrated} arbitrated.`,
      );
      router.refresh();
    } catch {
      setToast("Ingestion failed — check server logs.");
    } finally {
      setIngesting(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-edge bg-void/70 px-6 backdrop-blur-xl">
      <button
        onClick={onPalette}
        className="flex min-w-56 items-center gap-2 rounded-lg border border-edge bg-abyss/70 px-3 py-1.5 text-[12px] text-faint transition-colors hover:border-line hover:text-mute"
      >
        <Command size={13} />
        Search hackathons, commands…
        <kbd className="ml-auto rounded border border-edge bg-panel px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-3">
        <span className="hidden font-mono text-[11px] text-faint md:block">
          <CalendarClock size={11} className="mr-1 inline-block" />
          {clock}
        </span>
        <button
          onClick={runIngestion}
          disabled={ingesting}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-all",
            ingesting
              ? "border-edge bg-panel text-faint"
              : "border-neon/30 bg-neon/10 text-neon hover:bg-neon/20",
          )}
        >
          <Play size={12} className={ingesting ? "animate-pulse" : ""} />
          {ingesting ? "Ingesting…" : "Run Ingestion"}
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-fade-up rounded-xl border border-neon/30 bg-abyss p-4 text-[12px] text-slate-200 shadow-pop">
          <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.2em] text-neon">FEAT-01 · Ingestion Engine</span>
          {toast}
        </div>
      )}
    </header>
  );
}
