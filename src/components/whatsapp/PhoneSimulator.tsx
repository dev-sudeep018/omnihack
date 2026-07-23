"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ChevronDown, ShieldCheck, Smartphone, Loader2 } from "lucide-react";
import type { WaMessage } from "@/lib/types";
import { cn } from "@/components/ui";

const QUICK_COMMANDS = ["HELP", "DEADLINES", "SEARCH rust $10k+ online", "SEARCH ai-agents", "TEAM", "PIPELINE", "PASSPORT"];

let seq = 0;
const nextId = () => `m${++seq}`;
const nowIso = () => new Date().toISOString();

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function PhoneSimulator() {
  const [messages, setMessages] = useState<WaMessage[]>([
    {
      id: nextId(),
      from: "bot",
      kind: "text",
      body: "👋 Welcome to *OmniHack Protocol*. I track every hackathon on the internet so you don't have to.\n\nType HELP to see what I can do, or try a quick command below.",
      ts: nowIso(),
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setInput("");
    setSending(true);
    setMessages((m) => [...m, { id: nextId(), from: "user", kind: "text", body: clean, ts: nowIso() }]);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const json = await res.json();
      const replies: Omit<WaMessage, "id" | "from" | "ts">[] = json.replies ?? [];
      setMessages((m) => [
        ...m,
        ...replies.map((r) => ({ ...r, id: nextId(), from: "bot" as const, ts: nowIso() })),
      ]);
    } catch {
      setMessages((m) => [...m, { id: nextId(), from: "bot", kind: "text", body: "⚠ gateway error — try again.", ts: nowIso() }]);
    } finally {
      setSending(false);
    }
  };

  const renderBody = (body: string) =>
    body.split("\n").map((line, i) => {
      // minimal *bold* markdown used by the bot engine
      const parts = line.split(/(\*[^*]+\*)/g).map((p, j) =>
        p.startsWith("*") && p.endsWith("*") ? <strong key={j} className="font-semibold text-slate-100">{p.slice(1, -1)}</strong> : p,
      );
      return <span key={i} className="block">{parts.length ? parts : " "}</span>;
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      {/* Phone frame */}
      <div className="mx-auto w-full max-w-[420px]">
        <div className="overflow-hidden rounded-[28px] border border-edge bg-[#0b141a] shadow-pop">
          {/* header */}
          <div className="flex items-center gap-3 border-b border-white/5 bg-[#1f2c34] px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-neon to-cyanx font-display text-sm font-bold text-void">O</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-medium text-slate-100">OmniHack Protocol</div>
              <div className="flex items-center gap-1 text-[10.5px] text-neon">
                <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-neon" /> online · business account
              </div>
            </div>
            <Smartphone size={16} className="text-faint" />
          </div>

          {/* chat */}
          <div ref={scrollRef} className="h-[480px] space-y-2 overflow-y-auto bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0iIzFmMmMzNCIvPjwvc3ZnPg==')] px-3 py-4">
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-xl px-3 py-2 text-[12.5px] leading-5 shadow-sm",
                      m.from === "user" ? "rounded-br-sm bg-[#005c4b] text-slate-100" : "rounded-bl-sm bg-[#1f2c34] text-slate-200",
                    )}
                  >
                    {m.header && <div className="mb-1 font-display text-[12px] font-semibold text-neon">{m.header}</div>}
                    <div className="whitespace-normal">{renderBody(m.body)}</div>

                    {m.listItems && m.listItems.length > 0 && (
                      <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                        {m.listItems.map((li) => (
                          <button
                            key={li.id}
                            onClick={() => send(li.id)}
                            className="flex w-full items-start gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-left transition-colors hover:border-neon/40 hover:bg-neon/10"
                          >
                            <ChevronDown size={12} className="mt-0.5 shrink-0 -rotate-90 text-cyanx" />
                            <span>
                              <span className="block text-[12px] font-medium text-cyanx">{li.title}</span>
                              {li.description && <span className="block text-[10.5px] text-slate-400">{li.description}</span>}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {m.buttons && m.buttons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
                        {m.buttons.map((b) => (
                          <button
                            key={b.id}
                            onClick={() => send(b.id)}
                            className="rounded-lg border border-cyanx/30 bg-cyanx/10 px-2.5 py-1 text-[11.5px] font-medium text-cyanx transition-colors hover:bg-cyanx/20"
                          >
                            {b.title}
                          </button>
                        ))}
                      </div>
                    )}

                    {m.footer && <div className="mt-1.5 text-[10px] italic text-slate-500">{m.footer}</div>}
                    <div className={cn("mt-1 text-right font-mono text-[9px]", m.from === "user" ? "text-emerald-200/50" : "text-slate-500")}>
                      {fmtTime(m.ts)} {m.from === "user" && "✓✓"}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-xl rounded-bl-sm bg-[#1f2c34] px-3 py-2.5">
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-slate-400" />
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-slate-400 [animation-delay:200ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-slate-400 [animation-delay:400ms]" />
                </div>
              </div>
            )}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="flex items-center gap-2 border-t border-white/5 bg-[#1f2c34] px-3 py-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a command or message"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-[#2a3942] px-4 py-2 text-[12.5px] text-slate-100 outline-none placeholder:text-slate-500 focus:border-neon/40"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neon text-void transition-opacity disabled:opacity-40"
            >
              {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            </button>
          </form>
        </div>
      </div>

      {/* Side panel */}
      <div className="space-y-4">
        <div className="glass rounded-xl p-4">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Quick commands</div>
          <div className="flex flex-wrap gap-2">
            {QUICK_COMMANDS.map((c) => (
              <button
                key={c}
                onClick={() => send(c)}
                disabled={sending}
                className="rounded-lg border border-edge bg-abyss/70 px-3 py-1.5 font-mono text-[11.5px] text-cyanx transition-colors hover:border-cyanx/40 hover:bg-cyanx/10 disabled:opacity-40"
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="glass rounded-xl p-4">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Command grammar</div>
          <div className="space-y-1.5 font-mono text-[11px] leading-5 text-mute">
            <div><span className="text-neon">SEARCH</span> [tags…] [$10k+] [online] [before:2026-08-01]</div>
            <div><span className="text-neon">TRACK</span> / <span className="text-neon">UNTRACK</span> — via list message picks</div>
            <div><span className="text-neon">DEADLINES</span> — 48h warning digest</div>
            <div><span className="text-neon">TEAM</span> — skill-gap matchmaker over WhatsApp</div>
            <div><span className="text-neon">PIPELINE</span> · <span className="text-neon">PASSPORT</span> · <span className="text-neon">ALERTS</span></div>
            <div className="pt-1 text-faint">Free text falls back to semantic SEARCH. Buttons send ACTION:* payloads handled idempotently.</div>
          </div>
        </div>

        <div className="glass rounded-xl p-4">
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
            <ShieldCheck size={12} className="text-neon" /> Webhook status
          </div>
          <div className="space-y-1 text-[12px] text-mute">
            <div>Verify token: <code className="rounded bg-abyss px-1.5 py-0.5 font-mono text-[10.5px] text-neon">omnihack_verify</code></div>
            <div>Endpoint: <code className="rounded bg-abyss px-1.5 py-0.5 font-mono text-[10.5px] text-cyanx">GET/POST /api/whatsapp</code></div>
            <div className="pt-1 text-[11px] text-faint">
              This simulator exercises the exact handler a Meta Cloud API webhook invokes — including idempotent outbox persistence for every reply.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
