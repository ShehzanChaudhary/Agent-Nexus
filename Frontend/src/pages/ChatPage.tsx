import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PaperPlaneRight,
  Robot,
  Sparkle,
  Stop,
  CircleNotch,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import { TiltCard } from "../components/ui/TiltCard";
import {
  ApiError,
  conversations,
  streamChat,
  type ConversationMessage,
  type StreamEvent,
} from "../lib/api";
import { useConversationStore } from "../store/conversationStore";

interface ToolActivity {
  callId: string;
  name: string;
  status: "running" | "success" | "error" | "timeout";
  durationMs?: number;
}

interface Message {
  id: string;
  role: "agent" | "user";
  text: string;
  time: string;
  tools?: ToolActivity[];
  error?: string;
}

type LoadState =
  | { status: "ready" }
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean };

const GREETING_ID = "m0";
const TITLE_MAX_LEN = 60; // same cut the backend applies to the first message

const SUGGESTIONS = [
  "What time is it right now?",
  "Summarize open tickets from the last 24 hours",
  "Chart signups by plan for Q3",
];

const timeFormat: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
const clock = () => new Date().toLocaleTimeString(undefined, timeFormat);
const clockFrom = (iso: string) => new Date(iso).toLocaleTimeString(undefined, timeFormat);

const greeting = (): Message => ({
  id: GREETING_ID,
  role: "agent",
  text: "Hi, I'm connected and ready. I can use your tools, skills and agents. What would you like me to do?",
  time: clock(),
});

// Turns stored rows into what the screen shows:
//  - the assistant row that only carries tool_calls (content NULL) becomes chips
//    on the next assistant text bubble
//  - role=tool rows are raw results, never shown; system rows are never shown
function toUiMessages(history: ConversationMessage[]): Message[] {
  const out: Message[] = [];
  let pending: ToolActivity[] = [];

  for (const m of history) {
    if (m.role === "user") {
      out.push({ id: m.id, role: "user", text: m.content ?? "", time: clockFrom(m.createdAt) });
    } else if (m.role === "assistant") {
      for (const tc of m.toolCalls ?? []) {
        pending.push({ callId: tc.id, name: tc.name, status: "success" });
      }
      if (m.content) {
        out.push({
          id: m.id,
          role: "agent",
          text: m.content,
          time: clockFrom(m.createdAt),
          tools: pending.length > 0 ? pending : undefined,
        });
        pending = [];
      }
    }
  }

  // The chat ends right after tool calls, with no final text
  if (pending.length > 0) {
    out.push({
      id: crypto.randomUUID(),
      role: "agent",
      text: "",
      time: "",
      tools: pending,
      error: "This reply didn't finish.",
    });
  }
  return out;
}

function ToolChip({ tool }: { tool: ToolActivity }) {
  const running = tool.status === "running";
  const failed = tool.status === "error" || tool.status === "timeout";
  const tone = failed
    ? "border-rose-500/20 bg-rose-500/[0.08] text-rose-400"
    : running
      ? "border-signal-500/20 bg-signal-500/[0.08] text-signal-400"
      : "border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${tone}`}>
      {running ? (
        <CircleNotch size={12} className="animate-spin" />
      ) : failed ? (
        <WarningCircle size={12} weight="fill" />
      ) : (
        <CheckCircle size={12} weight="fill" />
      )}
      <span className="font-mono">{tool.name}</span>
      {tool.durationMs !== undefined && <span className="opacity-70">{tool.durationMs} ms</span>}
    </span>
  );
}

export function ChatPage() {
  const { conversationId: routeId } = useParams();
  const navigate = useNavigate();
  const addConversation = useConversationStore((s) => s.add);
  const openTitle = useConversationStore((s) => s.items.find((i) => i.id === routeId)?.title);

  const [messages, setMessages] = useState<Message[]>(() => (routeId ? [] : [greeting()]));
  const [loadState, setLoadState] = useState<LoadState>(() => (routeId ? { status: "loading" } : { status: "ready" }));
  const [reloadTick, setReloadTick] = useState(0);
  const [draft, setDraft] = useState("");
  const [streamingId, setStreamingId] = useState<string | null>(null);

  const currentIdRef = useRef<string | undefined>(routeId); // conversation shown right now
  const selfNavigatedRef = useRef<string | undefined>(undefined); // id of a chat WE just created
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // The URL decides which conversation is on screen
  useEffect(() => {
    // We created this chat ourselves and already show it, so don't wipe the live stream
    if (routeId && routeId === selfNavigatedRef.current) return;

    selfNavigatedRef.current = undefined;
    abortRef.current?.abort();
    currentIdRef.current = routeId;
    setStreamingId(null);
    setDraft("");

    if (!routeId) {
      setMessages([greeting()]);
      setLoadState({ status: "ready" });
      return;
    }

    let cancelled = false;
    setMessages([]);
    setLoadState({ status: "loading" });
    conversations
      .get(routeId)
      .then((detail) => {
        if (cancelled) return;
        setMessages(toUiMessages(detail.messages));
        setLoadState({ status: "ready" });
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadState({
          status: "error",
          message: err instanceof Error ? err.message : "Could not load this chat.",
          notFound: err instanceof ApiError && err.status === 404,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [routeId, reloadTick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  // Leaving the page mid-stream should close the connection
  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string) {
    const content = text.trim();
    if (!content || streamingId || loadState.status !== "ready") return;

    const agentId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", text: content, time: clock() },
      { id: agentId, role: "agent", text: "", time: clock() },
    ]);
    setDraft("");
    setStreamingId(agentId);

    const controller = new AbortController();
    abortRef.current = controller;

    const patch = (fn: (m: Message) => Message) =>
      setMessages((prev) => prev.map((m) => (m.id === agentId ? fn(m) : m)));

    let finished = false; // true once the server sent "done" or "error"

    function handleEvent(event: StreamEvent) {
      switch (event.type) {
        case "conversation":
          if (currentIdRef.current !== event.conversation_id) {
            // Brand-new chat: remember its id, put it in the URL and in the sidebar.
            // Same route, so React Router keeps this page mounted and the stream alive.
            currentIdRef.current = event.conversation_id;
            selfNavigatedRef.current = event.conversation_id;
            navigate(`/app/chat/${event.conversation_id}`, { replace: true });
            const now = new Date().toISOString();
            addConversation({
              id: event.conversation_id,
              title: content.slice(0, TITLE_MAX_LEN),
              agentId: null,
              createdAt: now,
              updatedAt: now,
            });
          }
          break;
        case "token":
          patch((m) => ({ ...m, text: m.text + event.text }));
          break;
        case "tool_call_started":
          patch((m) => ({
            ...m,
            tools: [...(m.tools ?? []), { callId: event.call_id, name: event.tool_name, status: "running" }],
          }));
          break;
        case "tool_call_finished":
          patch((m) => ({
            ...m,
            tools: (m.tools ?? []).map((t) =>
              t.callId === event.call_id ? { ...t, status: event.status, durationMs: event.duration_ms } : t,
            ),
          }));
          break;
        case "done":
          finished = true;
          break;
        case "error":
          finished = true;
          patch((m) => ({ ...m, error: event.message }));
          break;
      }
    }

    try {
      await streamChat(
        { message: content, conversation_id: currentIdRef.current },
        handleEvent,
        controller.signal,
      );
      if (!finished && !controller.signal.aborted) {
        patch((m) => ({ ...m, error: "The connection closed before the reply finished." }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        patch((m) => (m.text ? m : { ...m, error: "Stopped before a reply arrived." }));
      } else {
        patch((m) => ({ ...m, error: err instanceof Error ? err.message : "Something went wrong." }));
      }
    } finally {
      // Only clean up if no newer stream has taken over meanwhile
      if (abortRef.current === controller) abortRef.current = null;
      setStreamingId((cur) => (cur === agentId ? null : cur));
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  const showSuggestions =
    loadState.status === "ready" && messages.length === 1 && messages[0].id === GREETING_ID;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-6 flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Agent Chat</h1>
          <p className="mt-1 truncate text-sm text-zinc-500">
            {routeId ? (openTitle ?? "Conversation") : "New chat · Hub orchestrator"}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-3 py-1.5 text-xs font-medium text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Live
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto pr-1">
        {loadState.status === "loading" && (
          <p className="py-10 text-center text-sm text-zinc-600">Loading conversation…</p>
        )}

        {loadState.status === "error" && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-5 text-center text-sm text-rose-400">
            <p>
              {loadState.notFound
                ? "This chat doesn't exist anymore. It may have been deleted."
                : loadState.message}
            </p>
            <div className="mt-3 flex justify-center gap-4">
              {!loadState.notFound && (
                <button onClick={() => setReloadTick((t) => t + 1)} className="underline hover:text-rose-300">
                  Retry
                </button>
              )}
              <Link to="/app/chat" className="underline hover:text-rose-300">
                Start a new chat
              </Link>
            </div>
          </div>
        )}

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
                  {m.tools && m.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.tools.map((t) => (
                        <ToolChip key={t.callId} tool={t} />
                      ))}
                    </div>
                  )}
                  <div
                    className={
                      m.role === "agent"
                        ? "glass-panel whitespace-pre-wrap rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed text-zinc-200"
                        : "whitespace-pre-wrap rounded-2xl rounded-br-md bg-signal-500 px-4 py-3 text-sm leading-relaxed text-white shadow-diffuse-sm"
                    }
                  >
                    {m.text}
                    {m.error && <p className={m.text ? "mt-2 text-rose-400" : "text-rose-400"}>{m.error}</p>}
                    {!m.text && !m.error && streamingId === m.id && (
                      <span className="animate-pulse text-zinc-500">Thinking…</span>
                    )}
                  </div>
                  <span className="px-1 text-[11px] text-zinc-600">{m.time}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {showSuggestions && (
          <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3">
            {SUGGESTIONS.map((s, i) => (
              <motion.button
                key={s}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i }}
                onClick={() => void send(s)}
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
          {streamingId ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-base-800 text-zinc-200 transition-all active:scale-95"
              aria-label="Stop generating"
            >
              <Stop size={16} weight="fill" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim() || loadState.status !== "ready"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-signal-500 text-white transition-all active:scale-95 disabled:opacity-40"
              aria-label="Send message"
            >
              <PaperPlaneRight size={16} weight="fill" />
            </button>
          )}
        </div>
        <p className="mt-2 px-1 text-xs text-zinc-600">Enter to send</p>
      </form>
    </div>
  );
}