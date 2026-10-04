import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Power, TrashSimple, Star, Robot, CircleNotch, WarningCircle } from "@phosphor-icons/react";
import { StatusDot } from "../components/ui/StatusDot";
import { Button } from "../components/ui/Button";
import { TiltCard } from "../components/ui/TiltCard";
import { ConnectAgentModal } from "../components/modals/ConnectAgentModal";
import { useAgentStore } from "../store/agentStore";
import { AGENT_PROVIDERS, type Agent } from "../lib/api";
import { cn } from "../lib/utils";

const providerLabel = (value: string) => AGENT_PROVIDERS.find((p) => p.value === value)?.label ?? value;

export function AgentsPage() {
  const items = useAgentStore((s) => s.items);
  const status = useAgentStore((s) => s.status);
  const error = useAgentStore((s) => s.error);
  const actionError = useAgentStore((s) => s.actionError);
  const busy = useAgentStore((s) => s.busy);
  const load = useAgentStore((s) => s.load);
  const create = useAgentStore((s) => s.create);
  const connect = useAgentStore((s) => s.connect);
  const disconnect = useAgentStore((s) => s.disconnect);
  const setDefault = useAgentStore((s) => s.setDefault);
  const remove = useAgentStore((s) => s.remove);
  const clearActionError = useAgentStore((s) => s.clearActionError);

  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  function handlePower(a: Agent) {
    void (a.status === "connected" ? disconnect(a.id) : connect(a.id));
  }

  function handleRemove(a: Agent) {
    if (!window.confirm(`Remove "${a.name}"? Chats that used it will continue with the Hub.`)) return;
    void remove(a.id);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Agents</h1>
          <p className="mt-1 text-sm text-zinc-500">Connect to agents hosted anywhere — AWS, Azure, OpenAI, or your own infrastructure.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} weight="bold" />
          Connect Agent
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

      {status === "loading" && <p className="py-10 text-center text-sm text-zinc-600">Loading agents…</p>}

      {status === "error" && (
        <div className="mx-auto max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-5 text-center text-sm text-rose-400">
          <p>{error}</p>
          <button onClick={() => void load()} className="mt-3 underline hover:text-rose-300">
            Retry
          </button>
        </div>
      )}

      {status === "ready" && items.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-base-700 py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-base-800 text-zinc-500">
            <Robot size={22} />
          </div>
          <p className="font-medium text-zinc-200">No agents connected yet</p>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">Connect an agent hosted on Azure, AWS, OpenAI or your own servers.</p>
          <Button onClick={() => setModalOpen(true)} variant="secondary" className="mt-5">
            <Plus size={15} /> Connect Agent
          </Button>
        </div>
      )}

      {status === "ready" && items.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {items.map((agent, i) => {
            const pending = busy[agent.id];
            const switching = pending === "connect" || pending === "disconnect";
            return (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: pending === "delete" ? 0.5 : 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <TiltCard>
                  <div className="flex flex-col gap-4 p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-signal-500/10 text-signal-400">
                          <Robot size={20} weight="fill" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-medium text-zinc-100">{agent.name}</p>
                            <button
                              onClick={() => void setDefault(agent.id)}
                              disabled={!!pending}
                              aria-label={agent.isDefault ? "Default agent" : "Set as default agent"}
                              title={agent.isDefault ? "Default agent" : "Set as default agent"}
                              className="disabled:opacity-50"
                            >
                              {pending === "default" ? (
                                <CircleNotch size={14} className="animate-spin text-zinc-500" />
                              ) : (
                                <Star
                                  size={14}
                                  weight={agent.isDefault ? "fill" : "regular"}
                                  className={agent.isDefault ? "text-amber-400" : "text-zinc-700 hover:text-zinc-500"}
                                />
                              )}
                            </button>
                          </div>
                          <span className="mt-0.5 inline-block rounded-md bg-base-800 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                            {providerLabel(agent.provider)}
                          </span>
                        </div>
                      </div>
                      {switching ? (
                        <span className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-amber-400">
                          <CircleNotch size={13} className="animate-spin" />
                          {pending === "connect" ? "Connecting…" : "Disconnecting…"}
                        </span>
                      ) : (
                        <StatusDot status={agent.status} />
                      )}
                    </div>

                    {agent.description && <p className="text-sm leading-relaxed text-zinc-500">{agent.description}</p>}

                    <div className="flex items-center justify-between rounded-xl border border-base-800 bg-base-850/60 px-3.5 py-2.5">
                      <span className="truncate font-mono text-xs text-zinc-500" title={agent.endpoint}>
                        {agent.endpoint}
                      </span>
                    </div>

                    {agent.headerKeys.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-600">
                        <span>Headers:</span>
                        {agent.headerKeys.map((k) => (
                          <span key={k} className="rounded-md bg-base-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                            {k}
                          </span>
                        ))}
                      </div>
                    )}

                    {agent.status === "error" && agent.lastError && (
                      <p className="break-words rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 font-mono text-xs text-rose-400">
                        {agent.lastError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-1 pt-1">
                      <button
                        onClick={() => handlePower(agent)}
                        disabled={!!pending}
                        className={cn(
                          "rounded-lg p-2 transition-colors hover:bg-base-800 disabled:opacity-50",
                          agent.status === "connected" ? "text-emerald-400 hover:text-emerald-300" : "text-zinc-500 hover:text-zinc-200"
                        )}
                        aria-label={agent.status === "connected" ? "Disconnect" : "Connect"}
                        title={agent.status === "connected" ? "Disconnect" : "Connect"}
                      >
                        {switching ? <CircleNotch size={15} className="animate-spin" /> : <Power size={15} />}
                      </button>
                      <button
                        onClick={() => handleRemove(agent)}
                        disabled={!!pending}
                        className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
                        aria-label="Remove agent"
                      >
                        <TrashSimple size={15} />
                      </button>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      )}

      <ConnectAgentModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={create} />
    </div>
  );
}