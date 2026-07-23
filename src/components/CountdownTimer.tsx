"use client";

import { useEffect, useState } from "react";
import { cn } from "@/components/ui";

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

/** DST-safe live countdown — computed from the UTC instant only. */
export function CountdownTimer({ deadline, compact = false }: { deadline: string; compact?: boolean }) {
  const [ms, setMs] = useState(() => new Date(deadline).getTime() - Date.now());

  useEffect(() => {
    const t = setInterval(() => setMs(new Date(deadline).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);

  if (ms <= 0) {
    return <span className="font-mono text-[11px] text-faint">SUBMISSIONS CLOSED</span>;
  }

  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const urgent = s < 48 * 3600;

  if (compact) {
    return (
      <span className={cn("font-mono text-[11px]", urgent ? "text-amber" : "text-mute")}>
        {d > 0 ? `${d}d ` : ""}{pad(h)}:{pad(m)}:{pad(sec)}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {[
        { v: d, l: "days" },
        { v: h, l: "hrs" },
        { v: m, l: "min" },
        { v: sec, l: "sec" },
      ].map((u, i) => (
        <div key={i} className={cn("min-w-14 rounded-lg border px-2 py-1.5 text-center", urgent ? "border-amber/40 bg-amber/10" : "border-edge bg-abyss")}>
          <div className={cn("font-display text-lg font-semibold leading-5", urgent ? "text-amber" : "text-slate-100")}>{pad(u.v)}</div>
          <div className="font-mono text-[9px] uppercase tracking-widest text-faint">{u.l}</div>
        </div>
      ))}
    </div>
  );
}
