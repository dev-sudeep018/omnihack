import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { TrustSignal } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1000)}k`;
  return `$${Math.round(n)}`;
}

export function fmtDate(iso: string, opts?: Intl.DateTimeFormatOptions): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", ...opts });
}

export function timeLeft(iso: string, nowMs: number): { label: string; urgent: boolean; hours: number } {
  const ms = new Date(iso).getTime() - nowMs;
  const hours = Math.max(0, Math.round(ms / 3600000));
  if (ms <= 0) return { label: "closed", urgent: false, hours: 0 };
  if (hours < 48) return { label: `${hours}h left`, urgent: true, hours };
  const days = Math.round(hours / 24);
  return { label: `${days}d left`, urgent: days <= 5, hours };
}

export function Badge({ children, tone = "mute", className }: { children: React.ReactNode; tone?: "mute" | "neon" | "cyan" | "vio" | "amber" | "danger"; className?: string }) {
  const tones: Record<string, string> = {
    mute: "border-edge bg-abyss/80 text-mute",
    neon: "border-neon/30 bg-neon/10 text-neon",
    cyan: "border-cyanx/30 bg-cyanx/10 text-cyanx",
    vio: "border-vio/30 bg-vio/10 text-vio",
    amber: "border-amber/30 bg-amber/10 text-amber",
    danger: "border-danger/40 bg-danger/10 text-danger",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4", tones[tone], className)}>
      {children}
    </span>
  );
}

export function TrustBadge({ tier, score, signals }: { tier: string; score: number; signals: TrustSignal[] }) {
  const map: Record<string, { label: string; tone: "neon" | "mute" | "amber" | "danger"; icon: string }> = {
    verified: { label: "Verified", tone: "neon", icon: "🛡" },
    neutral: { label: "Neutral", tone: "mute", icon: "◌" },
    caution: { label: "Caution", tone: "amber", icon: "⚠" },
    blocked: { label: "Blocked", tone: "danger", icon: "✕" },
  };
  const m = map[tier] ?? map.neutral;
  const worst = signals.filter((s) => s.severity !== "info").slice(0, 2);
  return (
    <span className="group/trust relative inline-flex">
      <Badge tone={m.tone}>
        <span aria-hidden>{m.icon}</span> {m.label} {Math.round(score * 100)}
      </Badge>
      {worst.length > 0 && (
        <span className="pointer-events-none absolute left-0 top-full z-40 mt-1 hidden w-64 rounded-lg border border-edge bg-abyss p-2 text-[11px] text-mute shadow-pop group-hover/trust:block">
          <span className="mb-1 block font-semibold text-slate-300">Integrity Shield signals</span>
          {worst.map((s, i) => (
            <span key={i} className="block py-0.5">• {s.detail}</span>
          ))}
        </span>
      )}
    </span>
  );
}

export function EdgeScoreDial({ score, size = 44 }: { score: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, score));
  const color = pct >= 70 ? "#b6f34c" : pct >= 40 ? "#4ce3f3" : "#8b94a7";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} title={`Edge Score ${score}/100 — personalized win-odds composite`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1a2130" strokeWidth={3.5} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={3.5}
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono text-[11px] font-semibold" style={{ color }}>{score}</span>
    </div>
  );
}

export function SectionTitle({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      {kicker && <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-neon/80">{kicker}</div>}
      <h1 className="font-display text-2xl font-semibold text-slate-100">{title}</h1>
      {sub && <p className="mt-1 max-w-2xl text-sm text-mute">{sub}</p>}
    </div>
  );
}

export function Stat({ label, value, hint, accent = false }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={cn("glass glass-hover rounded-xl p-4", accent && "neon-ring")}>
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">{label}</div>
      <div className={cn("mt-1 font-display text-2xl font-semibold", accent ? "text-gradient" : "text-slate-100")}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-mute">{hint}</div>}
    </div>
  );
}

export function PlatformDots({ listings }: { listings: { platformId: string }[] }) {
  const colors: Record<string, string> = {
    devpost: "#4ce3f3", devfolio: "#8b7cf6", unstop: "#f3c44c", mlh: "#f36c4c", hackerearth: "#5eead4",
    dorahacks: "#b6f34c", taikai: "#ff8fb1", kaggle: "#7cc4f6", github: "#c9d1d9", twitter: "#6ea8ff", reddit: "#ff7a4c",
  };
  return (
    <span className="inline-flex items-center gap-1" title={`Indexed on: ${listings.map((l) => l.platformId).join(", ")}`}>
      {listings.slice(0, 6).map((l, i) => (
        <span
          key={i}
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: colors[l.platformId] ?? "#8b94a7", marginLeft: i > 0 ? -2 : 0 }}
        />
      ))}
      <span className="ml-1 text-[10px] text-faint">{listings.length > 1 ? `${listings.length} sources` : listings[0]?.platformId}</span>
    </span>
  );
}
