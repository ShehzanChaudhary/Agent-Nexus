import { useState } from "react";
import { Modal, Field, inputClasses } from "../ui/Modal";
import { Button } from "../ui/Button";
import type { McpServer } from "../../pages/ToolRegistryPage";

const TRANSPORTS = [
  { value: "stdio", label: "stdio (local command)", placeholder: "npx -y @modelcontextprotocol/server-..." },
  { value: "sse", label: "SSE (server-sent events)", placeholder: "https://mcp.example.com/sse" },
  { value: "http", label: "HTTP (streamable)", placeholder: "https://mcp.example.com/http" },
];

export function RegisterServerModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (server: McpServer) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [transport, setTransport] = useState("stdio");
  const [endpoint, setEndpoint] = useState("");

  const config = TRANSPORTS.find((t) => t.value === transport)!;

  function reset() {
    setName("");
    setDescription("");
    setTransport("stdio");
    setEndpoint("");
  }

  function handleSubmit() {
    if (!name.trim() || !endpoint.trim()) return;
    onCreate({
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim() || "No description provided.",
      transport,
      endpoint: endpoint.trim(),
      status: "disconnected",
    });
    reset();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Register MCP Server">
      <div className="flex flex-col gap-5">
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Notion" className={inputClasses} />
        </Field>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does this server provide access to?"
            rows={3}
            className={`${inputClasses} h-auto resize-none py-3`}
          />
        </Field>

        <Field label="Transport">
          <select value={transport} onChange={(e) => setTransport(e.target.value)} className={inputClasses}>
            {TRANSPORTS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label={transport === "stdio" ? "Command" : "Endpoint URL"}>
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder={config.placeholder}
            className={`${inputClasses} font-mono text-[13px]`}
          />
        </Field>

        <div className="mt-1 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !endpoint.trim()}>
            Register
          </Button>
        </div>
      </div>
    </Modal>
  );
}
