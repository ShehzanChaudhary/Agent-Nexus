import { useEffect, useRef, useState } from 'react'
import { Bot, CheckCircle2, Loader2, Send, User, XCircle } from 'lucide-react'
import clsx from 'clsx'
import { PageHeader } from '../components/layout/PageHeader'
import { useAppData } from '../context/AppDataContext'
import { providerLabel } from '../lib/agentProviders'
import type { ChatMessage, ToolCallEvent } from '../types'

function timeNow() {
  return new Date().toISOString()
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const initialMessages: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'agent',
    content:
      "Hi, I'm connected and ready. I can search the web, review code, query your database, and more. What would you like me to do?",
    timestamp: timeNow(),
  },
]

function pickScenario(input: string): { tool: string; skill: string; response: string } {
  const lower = input.toLowerCase()
  if (lower.includes('search') || lower.includes('news') || lower.includes('research')) {
    return {
      tool: 'http.fetch',
      skill: 'Web Search',
      response:
        "I searched the web and found several relevant sources. Here's a concise summary with the key points and citations you can follow up on.",
    }
  }
  if (lower.includes('review') || lower.includes('pr') || lower.includes('diff') || lower.includes('code')) {
    return {
      tool: 'github.get_file_contents',
      skill: 'Code Review',
      response:
        "I pulled the diff and reviewed it. I found one blocking issue (missing input validation) and two minor style suggestions. Want the full breakdown?",
    }
  }
  if (lower.includes('sql') || lower.includes('query') || lower.includes('data') || lower.includes('metric')) {
    return {
      tool: 'postgres.query',
      skill: 'SQL Analyst',
      response:
        'I ran the query against the analytics database and charted the results. Weekly active users trended up 12% over the period.',
    }
  }
  if (lower.includes('doc') || lower.includes('readme')) {
    return {
      tool: 'filesystem.read_file',
      skill: 'Doc Writer',
      response:
        "I read through the relevant source files and drafted structured documentation covering setup, usage, and the public API.",
    }
  }
  return {
    tool: 'filesystem.list_directory',
    skill: 'General Reasoning',
    response:
      "Here's how I'd approach that. Let me know if you'd like me to delegate this to a specialized sub-agent or take it further.",
  }
}

export function ChatPage() {
  const { agents } = useAppData()
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [input, setInput] = useState('')
  const [isResponding, setIsResponding] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const activeAgent = agents.find((a) => a.isDefault) ?? agents[0]

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  function handleSend() {
    const trimmed = input.trim()
    if (!trimmed || isResponding) return

    const userMessage: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: timeNow(),
    }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsResponding(true)

    const scenario = pickScenario(trimmed)
    const agentMessageId = `m-${Date.now() + 1}`
    const toolCallId = `tc-${Date.now()}`

    const pendingToolCall: ToolCallEvent = {
      id: toolCallId,
      name: scenario.tool,
      status: 'running',
      summary: `Invoking ${scenario.skill} skill…`,
    }

    setMessages((prev) => [
      ...prev,
      {
        id: agentMessageId,
        role: 'agent',
        content: '',
        timestamp: timeNow(),
        toolCalls: [pendingToolCall],
      },
    ])

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === agentMessageId
            ? {
                ...m,
                toolCalls: [
                  { ...pendingToolCall, status: 'success', summary: `${scenario.skill} completed` },
                ],
              }
            : m,
        ),
      )
    }, 900)

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === agentMessageId ? { ...m, content: scenario.response } : m)),
      )
      setIsResponding(false)
    }, 1700)
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <PageHeader
        title="Agent Chat"
        description={
          activeAgent ? `Talking to ${activeAgent.name} · ${providerLabel[activeAgent.provider]}` : 'No agent connected'
        }
      />

      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        {isResponding && (
          <div className="flex items-center gap-2 pl-11 text-sm text-[var(--color-text-muted)]">
            <Loader2 size={14} className="animate-spin" />
            Thinking…
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-[var(--color-border)] bg-white px-6 py-4">
        <div className="flex items-end gap-3 rounded-xl border border-[var(--color-border)] bg-white p-2 shadow-sm focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary-soft)]">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Ask the agent to search, review code, query data, or write docs…"
            rows={1}
            className="max-h-40 min-h-[36px] flex-1 resize-none border-0 bg-transparent px-2 py-1.5 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-faint)]"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isResponding}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--color-text-faint)]">
          Enter to send · Shift + Enter for a new line
        </p>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'
  return (
    <div className={clsx('flex items-start gap-3', isUser && 'flex-row-reverse')}>
      <div
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          isUser ? 'bg-slate-200 text-slate-600' : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
        )}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>
      <div className={clsx('max-w-[65%] space-y-2', isUser && 'flex flex-col items-end')}>
        {message.toolCalls?.map((call) => (
          <div
            key={call.id}
            className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs text-[var(--color-text-muted)]"
          >
            {call.status === 'running' && <Loader2 size={12} className="animate-spin text-[var(--color-primary)]" />}
            {call.status === 'success' && <CheckCircle2 size={12} className="text-[var(--color-success)]" />}
            {call.status === 'error' && <XCircle size={12} className="text-[var(--color-danger)]" />}
            <span className="font-mono text-[var(--color-text)]">{call.name}</span>
            <span>·</span>
            <span>{call.summary}</span>
          </div>
        ))}
        {message.content && (
          <div
            className={clsx(
              'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
              isUser
                ? 'bg-[var(--color-primary)] text-white'
                : 'border border-[var(--color-border)] bg-white text-[var(--color-text)]',
            )}
          >
            {message.content}
          </div>
        )}
        <span className="px-1 text-[11px] text-[var(--color-text-faint)]">{formatTime(message.timestamp)}</span>
      </div>
    </div>
  )
}
