import { useState } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import type { SkillInput } from "../../lib/api";

const CATEGORIES = ["General", "Coding", "Data", "Communication", "Research"];
const TEMPLATE = "## Instructions\n";

export function AddSkillModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: SkillInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [trigger, setTrigger] = useState("");
  const [instructions, setInstructions] = useState(TEMPLATE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The template alone isn't a skill: the agent would load an empty heading
  const wroteInstructions = instructions.trim() !== "" && instructions.trim() !== TEMPLATE.trim();
  const canSubmit = name.trim() !== "" && trigger.trim() !== "" && wroteInstructions;

  function reset() {
    setName("");
    setCategory("General");
    setTrigger("");
    setInstructions(TEMPLATE);
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    setError(null);
    onClose();
  }

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        category: category.toLowerCase(),
        trigger: trigger.trim(),
        instructions: instructions.trim(),
      });
      reset();
      onClose();
    } catch (err) {
      setError((err as Error).message); // stay open, keep what the user typed
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Add Skill">
      <div className="flex flex-col gap-5">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="e.g. Invoice Parser"
            className={inputClasses}
          />
        </Field>

        <Field label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClasses}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>

        <Field label="Trigger condition">
          <input
            value={trigger}
            onChange={(e) => setTrigger(e.target.value)}
            maxLength={500}
            placeholder="When should the agent use this skill?"
            className={inputClasses}
          />
        </Field>

        <Field label="SKILL.md instructions (Markdown)" helper="Write the steps the agent should follow once it loads this skill.">
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            maxLength={15000}
            rows={5}
            className={`${inputClasses} h-auto resize-none py-3 font-mono text-[13px] leading-relaxed`}
          />
        </Field>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-sm text-rose-400">
            <WarningCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-1 flex justify-end gap-3">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} loading={submitting} disabled={!canSubmit}>
            Add Skill
          </Button>
        </div>
      </div>
    </Modal>
  );
}