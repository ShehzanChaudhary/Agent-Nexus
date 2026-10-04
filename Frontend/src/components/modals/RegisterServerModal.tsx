import { useState } from "react";
import { Plus, X, WarningCircle } from "@phosphor-icons/react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import type { McpServerInput, McpTransport } from "../../lib/api";

const TRANSPORTS: { value: McpTransport; label: string; placeholder: string }[] = [
  { value: "stdio", label: "stdio (local command)", placeholder: "npx -y @modelcontextprotocol/server-..." },
  { value: "sse", label: "SSE (server-sent events)", placeholder: "https://mcp.example.com/sse" },
  { value: "http", label: "HTTP (streamable)", placeholder: "https://mcp.example.com/http" },
];

interface SecretRow {
  id: string;
  key: string;
  value: string;
}

export function RegisterServerModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: McpServerInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [transport, setTransport] = useState<McpTransport>("stdio");
  const [endpoint, setEndpoint] = useState("");
  const [rows, setRows] = useState<SecretRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = TRANSPORTS.find((t) => t.value === transport)!;
  const isStdio = transport === "stdio";

  // Rows left completely empty are ignored; a half-filled row blocks the form
  const filled = rows.filter((r) => r.key.trim() || r.value);
  const incomplete = filled.some((r) => !r.key.trim() || !r.value);
  const duplicate = !incomplete && new Set(filled.map((r) => r.key.trim())).size !== filled.length;
  const canSubmit = name.trim() !== "" && endpoint.trim() !== "" && !incomplete && !duplicate;

  function reset() {
    setName("");
    setDescription("");
    setTransport("stdio");
    setEndpoint("");
    setRows([]);
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    setError(null);
    onClose();
  }

  // Env vars and headers mean different things, and so do command and URL
  function changeTransport(next: McpTransport) {
    setTransport(next);
    setEndpoint("");
    setRows([]);
  }

  function addRow() {
    setRows((prev) => [...prev, { id: crypto.randomUUID(), key: "", value: "" }]);
  }

  function updateRow(id: string, patch: Partial<SecretRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    const secrets: Record<string, string> = {};
    for (const r of filled) secrets[r.key.trim()] = r.value;

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        description: description.trim() || undefined,
        transport,
        endpoint: endpoint.trim(),
        secrets,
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
    <Modal open={open} onClose={handleClose} title="Register MCP Server">
      <div className="flex flex-col gap-5">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="e.g. Notion"
            className={inputClasses}
          />
        </Field>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does this server provide access to?"
            rows={2}
            className={`${inputClasses} h-auto resize-none py-3`}
          />
        </Field>

        <Field label="Transport">
          <select
            value={transport}
            onChange={(e) => changeTransport(e.target.value as McpTransport)}
            className={inputClasses}
          >
            {TRANSPORTS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label={isStdio ? "Command" : "Endpoint URL"}
          helper={
            isStdio
              ? "Allowed: npx, uvx, node, python, python3, docker. No shell operators (; & | > <)."
              : undefined
          }
        >
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            maxLength={isStdio ? 1000 : 500}
            placeholder={config.placeholder}
            className={`${inputClasses} font-mono text-[13px]`}
          />
        </Field>

        <Field
          label={isStdio ? "Environment variables (optional)" : "HTTP headers (optional)"}
          helper="Stored encrypted. You can't read the values back after saving."
        >
          <div className="flex flex-col gap-2">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <input
                  value={r.key}
                  onChange={(e) => updateRow(r.id, { key: e.target.value })}
                  placeholder={isStdio ? "GITHUB_TOKEN" : "Authorization"}
                  autoComplete="off"
                  className={`${inputClasses} min-w-0 flex-1 font-mono text-[13px]`}
                />
                <input
                  type="password"
                  value={r.value}
                  onChange={(e) => updateRow(r.id, { value: e.target.value })}
                  placeholder="value"
                  autoComplete="new-password"
                  className={`${inputClasses} min-w-0 flex-1 font-mono text-[13px]`}
                />
                <button
                  type="button"
                  onClick={() => removeRow(r.id)}
                  aria-label="Remove row"
                  className="shrink-0 rounded-lg p-2 text-zinc-500 transition-colors hover:bg-base-800 hover:text-rose-400"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addRow}
              className="flex w-fit items-center gap-1.5 text-xs font-medium text-signal-400 transition-colors hover:text-signal-300"
            >
              <Plus size={12} weight="bold" /> Add {isStdio ? "variable" : "header"}
            </button>
            {incomplete && <p className="text-xs text-rose-400">Fill in both the name and the value, or remove the row.</p>}
            {duplicate && <p className="text-xs text-rose-400">Each name can appear only once.</p>}
          </div>
        </Field>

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
            Register
          </Button>
        </div>
      </div>
    </Modal>
  );
}