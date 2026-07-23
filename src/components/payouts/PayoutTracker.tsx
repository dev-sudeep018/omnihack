"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, AlertTriangle, Hourglass, Wallet as WalletIcon, ExternalLink } from "lucide-react";
import { Badge, Stat, cn, fmtDate, fmtUsd } from "@/components/ui";

interface PayoutItem {
  id: string;
  hackathon: string;
  slug: string;
  organizer: string;
  slaDays: number;
  amount: number;
  currency: string;
  chain: string | null;
  txHash: string | null;
  status: "settled" | "pending" | "expected" | "overdue";
  dueAt: string | null;
  settledAt: string | null;
  daysElapsed: number;
}

interface PayoutData {
  wallets: { chain: string; address: string }[];
  items: PayoutItem[];
  totals: { settled: number; pending: number; overdue: number };
}

const STATUS: Record<string, { label: string; tone: "neon" | "amber" | "cyan" | "danger"; icon: typeof Clock }> = {
  settled: { label: "Settled", tone: "neon", icon: CheckCircle2 },
  pending: { label: "Pending", tone: "amber", icon: Clock },
  expected: { label: "Expected", tone: "cyan", icon: Hourglass },
  overdue: { label: "Overdue", tone: "danger", icon: AlertTriangle },
};

export function PayoutTracker() {
  const [data, setData] = useState<PayoutData | null>(null);

  useEffect(() => {
    fetch("/api/payouts").then((r) => r.json()).then(setData);
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
        <div className="skeleton h-72 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Settled" value={fmtUsd(data.totals.settled)} hint="received & verified" accent />
        <Stat label="In Flight" value={fmtUsd(data.totals.pending)} hint="expected + pending" />
        <Stat label="Overdue" value={fmtUsd(data.totals.overdue)} hint="past organizer SLA" />
      </div>

      {/* Wallets */}
      <div className="glass rounded-xl p-4">
        <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
          <WalletIcon size={12} /> Registered payout wallets
        </div>
        <div className="flex flex-wrap gap-2">
          {data.wallets.map((w) => (
            <span key={w.address} className="inline-flex items-center gap-2 rounded-lg border border-edge bg-abyss/70 px-3 py-1.5 font-mono text-[11px] text-mute">
              <Badge tone="vio">{w.chain}</Badge>
              {w.address.slice(0, 10)}…{w.address.slice(-6)}
            </span>
          ))}
        </div>
      </div>

      {/* Payout ledger */}
      <div className="space-y-2.5">
        {data.items.map((p, i) => {
          const s = STATUS[p.status] ?? STATUS.expected;
          const Icon = s.icon;
          const slaPct = p.status === "settled" ? 100 : Math.min(100, Math.round((p.daysElapsed / Math.max(1, p.slaDays)) * 100));
          const barColor = p.status === "settled" ? "#b6f34c" : p.status === "overdue" ? "#f36c4c" : slaPct > 75 ? "#f3c44c" : "#4ce3f3";
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass glass-hover rounded-xl p-4"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                  p.status === "settled" ? "border-neon/30 bg-neon/10 text-neon"
                  : p.status === "overdue" ? "border-danger/40 bg-danger/10 text-danger"
                  : "border-amber/30 bg-amber/10 text-amber")}>
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/hackathons/${p.slug}`} className="block truncate text-[13.5px] font-medium text-slate-100 hover:text-neon">
                    {p.hackathon}
                  </Link>
                  <div className="mt-0.5 text-[11px] text-mute">
                    {p.organizer} · SLA {p.slaDays}d · {p.daysElapsed}d elapsed
                    {p.dueAt && p.status !== "settled" && <> · due {fmtDate(p.dueAt)}</>}
                    {p.settledAt && <> · settled {fmtDate(p.settledAt)}</>}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg font-semibold text-slate-100">
                    {p.currency === "USD" ? fmtUsd(p.amount) : `${p.amount} ${p.currency}`}
                  </div>
                  <Badge tone={s.tone} className="mt-0.5">{s.label}</Badge>
                </div>
              </div>
              {/* SLA progress */}
              <div className="mt-3 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-abyss">
                  <div className="h-full rounded-full transition-all" style={{ width: `${slaPct}%`, backgroundColor: barColor }} />
                </div>
                <span className="font-mono text-[10px] text-faint">{slaPct}% of SLA</span>
              </div>
              {p.txHash && (
                <div className="mt-2 flex items-center gap-2 font-mono text-[10.5px] text-mute">
                  <Badge tone="cyan">{p.chain}</Badge>
                  <a
                    href={`https://solscan.io/tx/${p.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-cyanx hover:underline"
                  >
                    {p.txHash.slice(0, 18)}… <ExternalLink size={10} />
                  </a>
                  <span className="text-faint">settlement proof</span>
                </div>
              )}
              {p.status === "overdue" && (
                <div className="mt-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-1.5 text-[11px] text-danger">
                  Organizer breached payout SLA — a dispute case has been opened and their Integrity Shield score was debited.
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
