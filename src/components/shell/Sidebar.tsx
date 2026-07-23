"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Radar, LayoutGrid, Activity, KanbanSquare, Users, Fingerprint, Wallet, MessageCircle, BarChart3, Hexagon,
} from "lucide-react";
import { cn } from "@/components/ui";

const NAV = [
  {
    section: "Discover",
    items: [
      { href: "/", label: "Overview", icon: Radar },
      { href: "/feed", label: "Universal Feed", icon: LayoutGrid },
      { href: "/pulse", label: "Live Pulse", icon: Activity },
    ],
  },
  {
    section: "Compete",
    items: [
      { href: "/pipeline", label: "My Pipeline", icon: KanbanSquare },
      { href: "/teams", label: "Team Matchmaker", icon: Users },
    ],
  },
  {
    section: "Identity",
    items: [
      { href: "/passport", label: "Builder Passport", icon: Fingerprint },
      { href: "/payouts", label: "Prize Payouts", icon: Wallet },
    ],
  },
  {
    section: "Channels",
    items: [{ href: "/whatsapp", label: "WhatsApp Bot", icon: MessageCircle }],
  },
  {
    section: "Business",
    items: [{ href: "/organizer", label: "Organizer Suite", icon: BarChart3 }],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-edge bg-abyss/80 backdrop-blur-xl">
      <Link href="/" className="flex items-center gap-3 border-b border-edge px-5 py-4">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-neon/40 bg-neon/10">
          <Hexagon size={18} className="text-neon" strokeWidth={2.2} />
          <span className="absolute h-1.5 w-1.5 animate-pulse-dot rounded-full bg-neon" />
        </span>
        <span>
          <span className="block font-display text-[15px] font-semibold leading-4 text-slate-100">OMNIHACK</span>
          <span className="block font-mono text-[9px] uppercase tracking-[0.3em] text-neon/70">Protocol v1</span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((group) => (
          <div key={group.section} className="mb-5">
            <div className="mb-1.5 px-2 font-mono text-[10px] uppercase tracking-[0.22em] text-faint">{group.section}</div>
            {group.items.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-all duration-200",
                    active
                      ? "border border-neon/25 bg-neon/10 font-medium text-neon"
                      : "border border-transparent text-mute hover:bg-panel hover:text-slate-200",
                  )}
                >
                  <Icon size={15} strokeWidth={2} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-edge p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-vio to-cyanx font-display text-xs font-bold text-void">NC</span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-slate-200">Nova Chen</span>
            <span className="block font-mono text-[10px] text-faint">@nova · passport public</span>
          </span>
        </div>
        <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-faint">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-neon" />
          11 sources · ingestion nominal
        </div>
      </div>
    </aside>
  );
}
