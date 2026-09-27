import { useState } from "react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import type { Skill } from "../../pages/SkillsPage";

const CATEGORIES = ["General", "Coding", "Data", "Communication", "Research"];

export function AddSkillModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (skill: Skill) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [trigger, setTrigger] = useState("");
  const [instructions, setInstructions] = useState("## Instructions\n");

  function reset() {
    setName("");
    setCategory("General");
    setTrigger("");
    setInstructions("## Instructions\n");
  }

  function handleSubmit() {
    if (!name.trim() || !trigger.trim()) return;
    onCreate({
      id: crypto.randomUUID(),
      name: name.trim(),
      category: category.toLowerCase(),
      trigger: trigger.trim(),
      enabled: true,
      runs: 0,
    });
    reset();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Skill">
      <div className="flex flex-col gap-5">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            placeholder="When should the agent use this skill?"
            className={inputClasses}
          />
        </Field>

        <Field label="SKILL.md instructions (Markdown)">
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={5}
            className={`${inputClasses} h-auto resize-none py-3 font-mono text-[13px] leading-relaxed`}
          />
        </Field>

        <div className="mt-1 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !trigger.trim()}>
            Add Skill
          </Button>
        </div>
      </div>
    </Modal>
  );
}
