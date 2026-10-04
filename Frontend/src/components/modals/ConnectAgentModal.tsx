import { useState } from "react";
import { Plus, TrashSimple, LockKey, WarningCircle } from "@phosphor-icons/react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import { AGENT_PROVIDERS, type AgentInput, type AgentProvider } from "../../lib/api";

interface HeaderRow {
  id: string;
  key: string;
  value: string;
}

const newRow = (key = ""): HeaderRow => ({ id: crypto.randomUUID(), key, value: "" });

export function ConnectAgentModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: AgentInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [provider, setProvider] = useState<AgentProvider>(AGENT_PROVIDERS[0].value);
  const [endpoint, setEndpoint] = useState("");
  const [rows, setRows] = useState<HeaderRow[]>(() => [newRow("Authorization")]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A row with no value is ignored (so the pre-filled Authorization row never blocks the form).
  // A value without a name is a mistake, and so is the same name twice.
  const filled = rows.filter((r) => r.value.trim() !== "");
  const missingName = filled.some((r) => r.key.trim() === "");
  const duplicate =
    !missingName && new Set(filled.map((r) => r.key.trim().toLowerCase())).size !== filled.length;
  const canSubmit = name.trim() !== "" && endpoint.trim() !== "" && !missingName && !duplicate;

  function updateRow(id: string, patch: Partial<HeaderRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function reset() {
    setName("");
    setDescription("");
    setProvider(AGENT_PROVIDERS[0].value);
    setEndpoint("");
    setRows([newRow("Authorization")]);
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    setError(null);
    onClose();
  }

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    const headers: Record<string, string> = {};
    for (const r of filled) headers[r.key.trim()] = r.value.trim();

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        description: description.trim() || undefined,
        provider,
        endpoint: endpoint.trim(),
        headers,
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
    <Modal open={open} onClose={handleClose} title="Connect Agent">
      <div className="flex max-h-[65vh] flex-col gap-5 overflow-y-auto pr-1">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="e.g. Support Assistant"
            className={inputClasses}
          />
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
          <select value={provider} onChange={(e) => setProvider(e.target.value as AgentProvider)} className={inputClasses}>
            {AGENT_PROVIDERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Endpoint URL">
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            maxLength={500}
            placeholder="https://your-agent.example.com/invoke"
            className={`${inputClasses} font-mono text-[13px]`}
          />
        </Field>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-300">Headers (optional)</label>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, newRow()])}
              className="flex items-center gap-1 text-xs font-medium text-signal-400 hover:text-signal-300"
            >
              <Plus size={13} weight="bold" /> Add header
            </button>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="flex gap-2">
              <input
                value={r.key}
                onChange={(e) => updateRow(r.id, { key: e.target.value })}
                placeholder="Authorization"
                autoComplete="off"
                className={`${inputClasses} min-w-0 flex-1 font-mono text-[13px]`}
              />
              <input
                type="password"
                value={r.value}
                onChange={(e) => updateRow(r.id, { value: e.target.value })}
                placeholder="Bearer sk-..."
                autoComplete="new-password"
                className={`${inputClasses} min-w-0 flex-[1.4] font-mono text-[13px]`}
              />
              <button
                type="button"
                onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                aria-label="Remove header"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
              >
                <TrashSimple size={15} />
              </button>
            </div>
          ))}
          {missingName && <p className="text-xs text-rose-400">A header with a value needs a name.</p>}
          {duplicate && <p className="text-xs text-rose-400">Each header name can appear only once.</p>}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-base-700 bg-base-850/60 px-3.5 py-3 text-xs text-zinc-500">
          <LockKey size={15} className="mt-0.5 shrink-0 text-zinc-600" />
          Header values are encrypted on the server and can't be read back after saving. They are used only when AgentHub calls the endpoint above.
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-sm text-rose-400">
            <WarningCircle size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}

        <div className="mt-1 flex justify-end gap-3">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} loading={submitting} disabled={!canSubmit}>
            Connect
          </Button>
        </div>
      </div>
    </Modal>
  );
}