"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Zap } from "lucide-react";
import type { HackathonDTO } from "@/lib/types";
import { cn, fmtUsd } from "@/components/ui";

const ACTIONS = [
  { id: "go-feed", label: "Open Universal Feed", href: "/feed", hint: "FEAT-02" },
  { id: "go-pipeline", label: "Open Pipeline Kanban", href: "/pipeline", hint: "FEAT-02" },
  { id: "go-teams", label: "Find teammates", href: "/teams", hint: "FEAT-04" },
  { id: "go-whatsapp", label: "Open WhatsApp bot", href: "/whatsapp", hint: "FEAT-03" },
  { id: "go-passport", label: "View Builder Passport", href: "/passport", hint: "FEAT-09" },
  { id: "go-payouts", label: "Track prize payouts", href: "/payouts", hint: "FEAT-10" },
  { id: "go-pulse", label: "Live Pulse change feed", href: "/pulse", hint: "FEAT-13" },
  { id: "go-organizer", label: "Organizer ROI suite", href: "/organizer", hint: "FEAT-11" },
  { id: "ics", label: "Export calendar (.ics)", href: "/api/calendar.ics", hint: "FEAT-08" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<HackathonDTO[]>([]);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setResults([]);
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/hackathons?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      setResults((json.items ?? []).slice(0, 6));
      setCursor(0);
    }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const entries = [
    ...results.map((h) => ({ kind: "hack" as const, id: h.id, label: h.title, hint: `${fmtUsd(h.prizePoolUsd)} · Edge ${h.edge?.score ?? "–"}`, href: `/hackathons/${h.slug}` })),
    ...ACTIONS.filter((a) => a.label.toLowerCase().includes(q.toLowerCase())).map((a) => ({ kind: "action" as const, ...a })),
  ];

  const go = useCallback(
    (href: string) => {
      onClose();
      if (href.startsWith("/api/")) window.location.href = href;
      else router.push(href);
    },
    [onClose, router],
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center pt-[14vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-void/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-xl animate-fade-up overflow-hidden rounded-2xl border border-line bg-abyss shadow-pop"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(entries.length - 1, c + 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
          if (e.key === "Enter" && entries[cursor]) go(entries[cursor].href);
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="flex items-center gap-3 border-b border-edge px-4 py-3">
          <Search size={15} className="text-faint" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search every hackathon on the internet…"
            className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-faint"
          />
          <Zap size={13} className="text-neon" />
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {entries.length === 0 && (
            <div className="px-3 py-6 text-center text-[12px] text-faint">
              Type to search the canonical graph — or pick an action above.
            </div>
          )}
          {entries.map((e, i) => (
            <button
              key={e.id}
              onClick={() => go(e.href)}
              onMouseEnter={() => setCursor(i)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors",
                i === cursor ? "bg-panel text-slate-100" : "text-mute",
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", e.kind === "hack" ? "bg-cyanx" : "bg-neon")} />
              <span className="truncate">{e.label}</span>
              <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-faint">
                {e.hint} <ArrowRight size={10} />
              </span>
            </button>
          ))}
        </div>
        <div className="border-t border-edge px-4 py-2 font-mono text-[10px] text-faint">
          ↑↓ navigate · ⏎ open · esc close
        </div>
      </div>
    </div>
  );
}
