import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, TrashSimple, Lightning, FileText } from "@phosphor-icons/react";
import { TiltCard } from "../components/ui/TiltCard";
import { Toggle } from "../components/ui/Toggle";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { AddSkillModal } from "../components/modals/AddSkillModal";
import { cn } from "../lib/utils";

export interface Skill {
  id: string;
  name: string;
  category: string;
  trigger: string;
  enabled: boolean;
  runs: number;
}

const INITIAL_SKILLS: Skill[] = [
  { id: "1", name: "Web Search", category: "research", trigger: "When the user asks about current events or unfamiliar topics.", enabled: true, runs: 412 },
  { id: "2", name: "Code Review", category: "coding", trigger: "When the user shares a diff or asks for a review.", enabled: true, runs: 268 },
  { id: "3", name: "SQL Analyst", category: "data", trigger: "When the request involves querying or analyzing tabular data.", enabled: true, runs: 153 },
  { id: "4", name: "Email Drafting", category: "communication", trigger: "When the user needs to write or reply to an email.", enabled: false, runs: 74 },
  { id: "5", name: "Doc Writer", category: "coding", trigger: "When the user asks for README or API documentation.", enabled: true, runs: 91 },
  { id: "6", name: "Data Visualization", category: "data", trigger: "When the user wants to visualize a dataset or metric.", enabled: true, runs: 58 },
];

const TABS = ["All", "General", "Coding", "Data", "Communication", "Research"];

export function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>(INITIAL_SKILLS);
  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(
    () =>
      skills.filter((s) => {
        const matchesTab = tab === "All" || s.category === tab.toLowerCase();
        const matchesQuery = s.name.toLowerCase().includes(query.toLowerCase());
        return matchesTab && matchesQuery;
      }),
    [skills, tab, query]
  );

  function toggleSkill(id: string) {
    setSkills((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  }

  function removeSkill(id: string) {
    setSkills((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Skills</h1>
          <p className="mt-1 text-sm text-zinc-500">SKILL.md instructions the agent can invoke automatically based on the conversation.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} weight="bold" />
          Add Skill
        </Button>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search skills..."
          className="h-10 w-full rounded-xl border border-base-700 bg-base-850 px-4 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-signal-500/60 focus:ring-2 focus:ring-signal-500/15 md:max-w-xs"
        />
        <div className="flex flex-wrap gap-1 rounded-xl border border-base-800 bg-base-900 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                tab === t ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {tab === t && (
                <motion.div layoutId="skill-tab" className="absolute inset-0 rounded-lg bg-base-800" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              <span className="relative z-10">{t}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState onAdd={() => setModalOpen(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((skill, i) => (
            <motion.div
              key={skill.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <TiltCard>
                <div className="flex h-full flex-col gap-4 p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-signal-500/10 text-signal-400">
                        <Lightning size={18} weight="fill" />
                      </div>
                      <div>
                        <p className="font-medium text-zinc-100">{skill.name}</p>
                        <Badge tone={skill.category}>{skill.category}</Badge>
                      </div>
                    </div>
                    <Toggle checked={skill.enabled} onChange={() => toggleSkill(skill.id)} label={`Toggle ${skill.name}`} />
                  </div>

                  <div className="rounded-xl border border-base-800 bg-base-850/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-600">Trigger</p>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{skill.trigger}</p>
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-1 text-xs text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <Lightning size={13} /> {skill.runs} runs
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <FileText size={13} /> SKILL.md
                      </span>
                      <button
                        onClick={() => removeSkill(skill.id)}
                        className="flex items-center gap-1 text-rose-500/80 transition-colors hover:text-rose-400"
                      >
                        <TrashSimple size={13} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      )}

      <AddSkillModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={(s) => setSkills((prev) => [s, ...prev])} />
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-base-700 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-base-800 text-zinc-500">
        <Lightning size={22} />
      </div>
      <p className="font-medium text-zinc-200">No skills match yet</p>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">Try a different search, or add a new SKILL.md so the agent can pick it up automatically.</p>
      <Button onClick={onAdd} variant="secondary" className="mt-5">
        <Plus size={15} /> Add Skill
      </Button>
    </div>
  );
}
