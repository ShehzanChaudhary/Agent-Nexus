import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, TrashSimple, Lightning, FileText, WarningCircle } from "@phosphor-icons/react";
import { TiltCard } from "../components/ui/TiltCard";
import { Toggle } from "../components/ui/Toggle";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { AddSkillModal } from "../components/modals/AddSkillModal";
import { useSkillStore } from "../store/skillStore";
import { cn } from "../lib/utils";
import type { Skill } from "../lib/api";

const TABS = ["All", "General", "Coding", "Data", "Communication", "Research"];

export function SkillsPage() {
  const items = useSkillStore((s) => s.items);
  const status = useSkillStore((s) => s.status);
  const error = useSkillStore((s) => s.error);
  const actionError = useSkillStore((s) => s.actionError);
  const busyIds = useSkillStore((s) => s.busyIds);
  const load = useSkillStore((s) => s.load);
  const create = useSkillStore((s) => s.create);
  const toggle = useSkillStore((s) => s.toggle);
  const remove = useSkillStore((s) => s.remove);
  const clearActionError = useSkillStore((s) => s.clearActionError);

  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      items.filter((s) => {
        const matchesTab = tab === "All" || s.category === tab.toLowerCase();
        const matchesQuery = s.name.toLowerCase().includes(query.toLowerCase());
        return matchesTab && matchesQuery;
      }),
    [items, tab, query]
  );

  function handleRemove(skill: Skill) {
    if (!window.confirm(`Remove "${skill.name}"? The agent won't be able to use it anymore.`)) return;
    void remove(skill.id);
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

      {actionError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-sm text-rose-400">
          <WarningCircle size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{actionError}</span>
          <button onClick={clearActionError} className="underline hover:text-rose-300">
            Dismiss
          </button>
        </div>
      )}

      {status === "loading" && <p className="py-10 text-center text-sm text-zinc-600">Loading skills…</p>}

      {status === "error" && (
        <div className="mx-auto max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-5 text-center text-sm text-rose-400">
          <p>{error}</p>
          <button onClick={() => void load()} className="mt-3 underline hover:text-rose-300">
            Retry
          </button>
        </div>
      )}

      {status === "ready" &&
        (filtered.length === 0 ? (
          <EmptyState hasAny={items.length > 0} onAdd={() => setModalOpen(true)} />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((skill, i) => (
              <motion.div
                key={skill.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: busyIds.includes(skill.id) ? 0.6 : 1, y: 0 }}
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
                      <Toggle checked={skill.enabled} onChange={() => void toggle(skill.id)} label={`Toggle ${skill.name}`} />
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
                          onClick={() => handleRemove(skill)}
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
        ))}

      <AddSkillModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={create} />
    </div>
  );
}

function EmptyState({ hasAny, onAdd }: { hasAny: boolean; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-base-700 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-base-800 text-zinc-500">
        <Lightning size={22} />
      </div>
      <p className="font-medium text-zinc-200">{hasAny ? "No skills match" : "No skills yet"}</p>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">
        {hasAny
          ? "Try a different search or category."
          : "Add a SKILL.md so the agent can pick it up automatically."}
      </p>
      <Button onClick={onAdd} variant="secondary" className="mt-5">
        <Plus size={15} /> Add Skill
      </Button>
    </div>
  );
}