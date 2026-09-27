import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Power, TrashSimple, CaretRight, Plugs } from "@phosphor-icons/react";
import { StatusDot, type Status } from "../components/ui/StatusDot";
import { Button } from "../components/ui/Button";
import { RegisterServerModal } from "../components/modals/RegisterServerModal";
import { cn } from "../lib/utils";

export interface McpServer {
  id: string;
  name: string;
  description: string;
  transport: string;
  endpoint: string;
  status: Status;
}

const INITIAL: McpServer[] = [
  { id: "1", name: "GitHub", description: "Repository, issue, and pull request operations.", transport: "stdio", endpoint: "npx -y @modelcontextprotocol/server-github", status: "connected" },
  { id: "2", name: "Postgres", description: "Read-only access to the analytics database.", transport: "stdio", endpoint: "npx -y @modelcontextprotocol/server-postgres", status: "connected" },
  { id: "3", name: "Slack", description: "Send messages and read channel history.", transport: "sse", endpoint: "https://mcp.internal/slack/sse", status: "error" },
  { id: "4", name: "Filesystem", description: "Sandboxed read/write access to the workspace directory.", transport: "stdio", endpoint: "npx -y @modelcontextprotocol/server-filesystem", status: "connected" },
  { id: "5", name: "HTTP Fetch", description: "General-purpose outbound HTTP requests.", transport: "http", endpoint: "https://mcp.internal/http/fetch", status: "disconnected" },
];

export function ToolRegistryPage() {
  const [servers, setServers] = useState<McpServer[]>(INITIAL);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  function remove(id: string) {
    setServers((prev) => prev.filter((s) => s.id !== id));
  }

  function togglePower(id: string) {
    setServers((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === "connected" ? "disconnected" : "connected" } : s
      )
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Tool Registry</h1>
          <p className="mt-1 text-sm text-zinc-500">MCP servers the agent can connect to for external tool calls.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} weight="bold" />
          Register MCP Server
        </Button>
      </div>

      <div className="glass-panel rounded-3xl">
        <div className="grid grid-cols-[1.6fr_0.6fr_1.4fr_0.8fr_auto] gap-4 border-b border-base-800 px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-zinc-600">
          <span>Server</span>
          <span>Transport</span>
          <span>Endpoint</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>

        <div className="divide-y divide-base-800/80">
          {servers.map((s, i) => (
            <motion.div
              key={s.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
            >
              <div className="grid grid-cols-[1.6fr_0.6fr_1.4fr_0.8fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-base-800/30">
                <button
                  onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                  className="flex min-w-0 items-center gap-2 text-left"
                >
                  <CaretRight
                    size={13}
                    className={cn("shrink-0 text-zinc-600 transition-transform", expanded === s.id && "rotate-90")}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-100">{s.name}</p>
                    <p className="truncate text-xs text-zinc-500">{s.description}</p>
                  </div>
                </button>
                <span className="w-fit rounded-md bg-base-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">{s.transport}</span>
                <span className="truncate font-mono text-xs text-zinc-500">{s.endpoint}</span>
                <StatusDot status={s.status} />
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => togglePower(s.id)}
                    className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-base-800 hover:text-zinc-200"
                    aria-label="Toggle connection"
                  >
                    <Power size={15} />
                  </button>
                  <button
                    onClick={() => remove(s.id)}
                    className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label="Remove server"
                  >
                    <TrashSimple size={15} />
                  </button>
                </div>
              </div>

              {expanded === s.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-base-850/40 px-6 pb-4 pl-11 text-sm text-zinc-500"
                >
                  Full endpoint: <span className="font-mono text-zinc-400">{s.endpoint}</span>
                </motion.div>
              )}
            </motion.div>
          ))}

          {servers.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <Plugs size={22} className="text-zinc-600" />
              <p className="text-sm text-zinc-500">No MCP servers registered yet.</p>
            </div>
          )}
        </div>
      </div>

      <RegisterServerModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={(s) => setServers((prev) => [s, ...prev])} />
    </div>
  );
}
