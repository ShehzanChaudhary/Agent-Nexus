import { useState } from "react";
import { Plus, TrashSimple, LockKey } from "@phosphor-icons/react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import type { Agent } from "../../pages/AgentsPage";

const PROVIDERS = ["Azure AI Foundry", "AWS Bedrock", "OpenAI", "Custom / Self-hosted"];

export function ConnectAgentModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (agent: Agent) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [endpoint, setEndpoint] = useState("");
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([{ key: "Authorization", value: "" }]);

  function updateHeader(i: number, field: "key" | "value", value: string) {
    setHeaders((prev) => prev.map((h, idx) => (idx === i ? { ...h, [field]: value } : h)));
  }

  function reset() {
    setName("");
    setDescription("");
    setProvider(PROVIDERS[0]);
    setEndpoint("");
    setHeaders([{ key: "Authorization", value: "" }]);
  }

  function handleSubmit() {
    if (!name.trim() || !endpoint.trim()) return;
    onCreate({
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim() || "No description provided.",
      provider,
      endpoint: endpoint.trim(),
      status: "disconnected",
      favorite: false,
    });
    reset();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Connect Agent">
      <div className="flex max-h-[65vh] flex-col gap-5 overflow-y-auto pr-1">
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Support Assistant" className={inputClasses} />
        </Field>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does this agent do?"
            rows={2}
            className={`${inputClasses} h-auto resize-none py-3`}
          />
        </Field>

        <Field label="Hosted on">
          <select value={provider} onChange={(e) => setProvider(e.target.value)} className={inputClasses}>
            {PROVIDERS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>

        <Field label="Endpoint URL">
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder="https://your-agent.example.com/invoke"
            className={`${inputClasses} font-mono text-[13px]`}
          />
        </Field>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-300">Headers</label>
            <button
              type="button"
              onClick={() => setHeaders((prev) => [...prev, { key: "", value: "" }])}
              className="flex items-center gap-1 text-xs font-medium text-signal-400 hover:text-signal-300"
            >
              <Plus size={13} weight="bold" /> Add header
            </button>
          </div>
          {headers.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={h.key}
                onChange={(e) => updateHeader(i, "key", e.target.value)}
                placeholder="Authorization"
                className={`${inputClasses} flex-1 font-mono text-[13px]`}
              />
              <input
                value={h.value}
                onChange={(e) => updateHeader(i, "value", e.target.value)}
                placeholder="Bearer sk-..."
                className={`${inputClasses} flex-[1.4] font-mono text-[13px]`}
              />
              <button
                type="button"
                onClick={() => setHeaders((prev) => prev.filter((_, idx) => idx !== i))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
              >
                <TrashSimple size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-base-700 bg-base-850/60 px-3.5 py-3 text-xs text-zinc-500">
          <LockKey size={15} className="mt-0.5 shrink-0 text-zinc-600" />
          Credentials are stored locally in this browser only and are never sent anywhere but the endpoint above.
        </div>

        <div className="mt-1 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !endpoint.trim()}>
            Connect
          </Button>
        </div>
      </div>
    </Modal>
  );
}
