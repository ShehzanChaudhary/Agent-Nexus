import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Power, TrashSimple, Star, Robot } from "@phosphor-icons/react";
import { StatusDot, type Status } from "../components/ui/StatusDot";
import { Button } from "../components/ui/Button";
import { TiltCard } from "../components/ui/TiltCard";
import { ConnectAgentModal } from "../components/modals/ConnectAgentModal";

export interface Agent {
  id: string;
  name: string;
  description: string;
  provider: string;
  endpoint: string;
  status: Status;
  favorite: boolean;
}

const INITIAL: Agent[] = [
  { id: "1", name: "Support Assistant", description: "Azure AI Foundry agent that triages and answers support tickets.", provider: "Azure AI Foundry", endpoint: "https://neurawave-ai.services.ai.azure.com/...", status: "connected", favorite: true },
  { id: "2", name: "Research Agent", description: "AWS Bedrock agent that researches open questions with cited sources.", provider: "AWS Bedrock", endpoint: "https://bedrock-agent-runtime.us-east-1.a...", status: "connected", favorite: false },
  { id: "3", name: "Data Analyst", description: "Self-hosted LangGraph agent for SQL analysis and charting.", provider: "Custom / Self-hosted", endpoint: "https://agents.internal.neurawave.dev/data-an...", status: "error", favorite: false },
  { id: "4", name: "Support Bot", description: "OpenAI Assistants API agent for drafting customer email replies.", provider: "OpenAI", endpoint: "https://api.openai.com/v1/threads/runs", status: "disconnected", favorite: false },
];

export function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>(INITIAL);
  const [modalOpen, setModalOpen] = useState(false);

  function toggleFavorite(id: string) {
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, favorite: !a.favorite } : a)));
  }

  function togglePower(id: string) {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: a.status === "connected" ? "disconnected" : "connected" } : a))
    );
  }

  function remove(id: string) {
    setAgents((prev) => prev.filter((a) => a.id !== id));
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {agents.map((agent, i) => (
          <motion.div
            key={agent.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <TiltCard>
              <div className="flex flex-col gap-4 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-signal-500/10 text-signal-400">
                      <Robot size={20} weight="fill" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-medium text-zinc-100">{agent.name}</p>
                        <button onClick={() => toggleFavorite(agent.id)} aria-label="Toggle favorite">
                          <Star
                            size={14}
                            weight={agent.favorite ? "fill" : "regular"}
                            className={agent.favorite ? "text-amber-400" : "text-zinc-700 hover:text-zinc-500"}
                          />
                        </button>
                      </div>
                      <span className="mt-0.5 inline-block rounded-md bg-base-800 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                        {agent.provider}
                      </span>
                    </div>
                  </div>
                  <StatusDot status={agent.status} />
                </div>

                <p className="text-sm leading-relaxed text-zinc-500">{agent.description}</p>

                <div className="flex items-center justify-between rounded-xl border border-base-800 bg-base-850/60 px-3.5 py-2.5">
                  <span className="truncate font-mono text-xs text-zinc-500">{agent.endpoint}</span>
                </div>

                <div className="flex items-center justify-end gap-1 pt-1">
                  <button
                    onClick={() => togglePower(agent.id)}
                    className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-base-800 hover:text-zinc-200"
                    aria-label="Toggle connection"
                  >
                    <Power size={15} />
                  </button>
                  <button
                    onClick={() => remove(agent.id)}
                    className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label="Remove agent"
                  >
                    <TrashSimple size={15} />
                  </button>
                </div>
              </div>
            </TiltCard>
          </motion.div>
        ))}
      </div>

      <ConnectAgentModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={(a) => setAgents((prev) => [a, ...prev])} />
    </div>
  );
}
