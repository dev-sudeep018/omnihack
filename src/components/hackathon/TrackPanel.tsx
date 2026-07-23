"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BellPlus, BellOff } from "lucide-react";
import { cn } from "@/components/ui";

export function TrackPanel({ hackathonId, tracked: initial }: { hackathonId: string; tracked: boolean }) {
  const [tracked, setTracked] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const toggle = async () => {
    setBusy(true);
    try {
      await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hackathonId, action: tracked ? "untrack" : "track" }),
      });
      setTracked(!tracked);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={cn(
        "flex items-center gap-2 rounded-xl border px-4 py-2 text-[13px] font-semibold transition-all",
        tracked ? "border-neon/50 bg-neon/15 text-neon" : "border-edge bg-abyss text-slate-200 hover:border-line",
      )}
    >
      {tracked ? <BellOff size={14} /> : <BellPlus size={14} />}
      {tracked ? "Tracking — countdowns armed (48h/12h/1h)" : "Track this hackathon"}
    </button>
  );
}
