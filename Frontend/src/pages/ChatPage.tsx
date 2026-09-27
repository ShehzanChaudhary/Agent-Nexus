import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PaperPlaneRight, Robot, Sparkle } from "@phosphor-icons/react";
import { TiltCard } from "../components/ui/TiltCard";

interface Message {
  id: string;
  role: "agent" | "user";
  text: string;
  time: string;
}

const SUGGESTIONS = [
  "Summarize open tickets from the last 24 hours",
  "Review the diff on PR #482",
  "Chart signups by plan for Q3",
];

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "m0",
      role: "agent",
      text: "Hi, I'm connected and ready. I can search the web, review code, query your database, and more. What would you like me to do?",
      time: "9:31 PM",
    },
  ]);
  const [draft, setDraft] = useState("");

  function send(text: string) {
    if (!text.trim()) return;
    const now = new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text, time: now }]);
    setDraft("");
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "agent",
          text: "Got it — routing that through the Support Assistant now. This is a static preview response so you can see the layout in motion.",
          time: new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
        },
      ]);
    }, 700);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    send(draft);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Agent Chat</h1>
          <p className="mt-1 text-sm text-zinc-500">Talking to Support Assistant · Azure AI Foundry</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-3 py-1.5 text-xs font-medium text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Live
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto pr-1">
        <div className="flex flex-col gap-5 pb-6">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className={`flex items-end gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
              >
                {m.role === "agent" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-signal-500/15 text-signal-400">
                    <Robot size={16} weight="fill" />
                  </div>
                )}
                <div className={`flex max-w-[70%] flex-col gap-1 ${m.role === "user" ? "items-end" : "items-start"}`}>
                  <div
                    className={
                      m.role === "agent"
                        ? "glass-panel rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed text-zinc-200"
                        : "rounded-2xl rounded-br-md bg-signal-500 px-4 py-3 text-sm leading-relaxed text-white shadow-diffuse-sm"
                    }
                  >
                    {m.text}
                  </div>
                  <span className="px-1 text-[11px] text-zinc-600">{m.time}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {messages.length === 1 && (
          <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3">
            {SUGGESTIONS.map((s, i) => (
              <motion.button
                key={s}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i }}
                onClick={() => send(s)}
                className="group text-left"
              >
                <TiltCard className="h-full">
                  <div className="flex h-full flex-col justify-between gap-4 p-4">
                    <Sparkle size={16} className="text-signal-400" />
                    <p className="text-sm text-zinc-300 group-hover:text-zinc-100">{s}</p>
                  </div>
                </TiltCard>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <div className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask the agent to search, review code, query data, or write docs..."
            className="h-9 flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-600 outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-signal-500 text-white transition-all active:scale-95 disabled:opacity-40"
            aria-label="Send message"
          >
            <PaperPlaneRight size={16} weight="fill" />
          </button>
        </div>
        <p className="mt-2 px-1 text-xs text-zinc-600">Enter to send · Shift + Enter for a new line</p>
      </form>
    </div>
  );
}
