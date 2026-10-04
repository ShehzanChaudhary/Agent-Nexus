import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Plus, Power, TrashSimple, CaretRight, Plugs, CircleNotch, WarningCircle } from "@phosphor-icons/react";
import { StatusDot } from "../components/ui/StatusDot";
import { Button } from "../components/ui/Button";
import { RegisterServerModal } from "../components/modals/RegisterServerModal";
import { useMcpStore } from "../store/mcpStore";
import { cn } from "../lib/utils";
import type { McpServer } from "../lib/api";

export function ToolRegistryPage() {
  const items = useMcpStore((s) => s.items);
  const status = useMcpStore((s) => s.status);
  const error = useMcpStore((s) => s.error);
  const actionError = useMcpStore((s) => s.actionError);
  const busy = useMcpStore((s) => s.busy);
  const load = useMcpStore((s) => s.load);
  const create = useMcpStore((s) => s.create);
  const connect = useMcpStore((s) => s.connect);
  const disconnect = useMcpStore((s) => s.disconnect);
  const remove = useMcpStore((s) => s.remove);
  const clearActionError = useMcpStore((s) => s.clearActionError);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  function handlePower(s: McpServer) {
    void (s.status === "connected" ? disconnect(s.id) : connect(s.id));
  }

  function handleRemove(s: McpServer) {
    if (!window.confirm(`Remove "${s.name}"? Its tools will no longer be available to the agent.`)) return;
    if (expanded === s.id) setExpanded(null);
    void remove(s.id);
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

      {actionError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-sm text-rose-400">
          <WarningCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 break-words">{actionError}</span>
          <button onClick={clearActionError} className="underline hover:text-rose-300">
            Dismiss
          </button>
        </div>
      )}

      {status === "loading" && <p className="py-10 text-center text-sm text-zinc-600">Loading servers…</p>}

      {status === "error" && (
        <div className="mx-auto max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-5 text-center text-sm text-rose-400">
          <p>{error}</p>
          <button onClick={() => void load()} className="mt-3 underline hover:text-rose-300">
            Retry
          </button>
        </div>
      )}

      {status === "ready" && (
        <div className="glass-panel rounded-3xl">
          <div className="grid grid-cols-[1.6fr_0.6fr_1.4fr_0.8fr_auto] gap-4 border-b border-base-800 px-6 py-3 text-[11px] font-medium uppercase tracking-wide text-zinc-600">
            <span>Server</span>
            <span>Transport</span>
            <span>Endpoint</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>

          <div className="divide-y divide-base-800/80">
            {items.map((s, i) => {
              const pending = busy[s.id];
              const switching = pending === "connect" || pending === "disconnect";
              return (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: pending === "delete" ? 0.5 : 1 }}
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
                        {s.description && <p className="truncate text-xs text-zinc-500">{s.description}</p>}
                      </div>
                    </button>
                    <span className="w-fit rounded-md bg-base-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">{s.transport}</span>
                    <span className="truncate font-mono text-xs text-zinc-500">{s.endpoint}</span>
                    {switching ? (
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-amber-400">
                        <CircleNotch size={13} className="animate-spin" />
                        {pending === "connect" ? "Connecting…" : "Disconnecting…"}
                      </span>
                    ) : (
                      <StatusDot status={s.status} />
                    )}
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handlePower(s)}
                        disabled={!!pending}
                        className={cn(
                          "rounded-lg p-2 transition-colors hover:bg-base-800 disabled:opacity-50",
                          s.status === "connected" ? "text-emerald-400 hover:text-emerald-300" : "text-zinc-500 hover:text-zinc-200"
                        )}
                        aria-label={s.status === "connected" ? "Disconnect" : "Connect"}
                        title={s.status === "connected" ? "Disconnect" : "Connect"}
                      >
                        {switching ? <CircleNotch size={15} className="animate-spin" /> : <Power size={15} />}
                      </button>
                      <button
                        onClick={() => handleRemove(s)}
                        disabled={!!pending}
                        className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
                        aria-label="Remove server"
                      >
                        <TrashSimple size={15} />
                      </button>
                    </div>
                  </div>

                  {expanded === s.id && (
                    <div className="bg-base-850/40 px-6 pb-5 pl-11 pt-1 text-sm">
                      <div className="flex flex-col gap-4">
                        <Detail label={s.transport === "stdio" ? "Command" : "URL"}>
                          <span className="break-all font-mono text-zinc-400">{s.endpoint}</span>
                        </Detail>

                        {s.secretKeys.length > 0 && (
                          <Detail label={s.transport === "stdio" ? "Environment variables" : "Headers"}>
                            <div className="flex flex-wrap gap-1.5">
                              {s.secretKeys.map((k) => (
                                <span key={k} className="rounded-md bg-base-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                                  {k}
                                </span>
                              ))}
                            </div>
                            <p className="mt-1 text-xs text-zinc-600">Values are encrypted and never shown again.</p>
                          </Detail>
                        )}

                        {s.status === "error" && s.lastError && (
                          <Detail label="Last error">
                            <p className="break-words rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 font-mono text-xs text-rose-400">
                              {s.lastError}
                            </p>
                          </Detail>
                        )}

                        <Detail label={`Tools (${s.tools.length})`}>
                          {s.tools.length === 0 ? (
                            <p className="text-zinc-600">No tools yet. Connect the server to discover them.</p>
                          ) : (
                            <ul className="max-h-48 divide-y divide-base-800 overflow-y-auto rounded-lg border border-base-800">
                              {s.tools.map((t) => (
                                <li key={t.name} className="px-3 py-2">
                                  <p className="font-mono text-xs text-zinc-300">{t.name}</p>
                                  {t.description && <p className="mt-0.5 text-xs text-zinc-500">{t.description}</p>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </Detail>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}

            {items.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <Plugs size={22} className="text-zinc-600" />
                <p className="text-sm text-zinc-500">No MCP servers registered yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <RegisterServerModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={create} />
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-600">{label}</p>
      {children}
    </div>
  );
}