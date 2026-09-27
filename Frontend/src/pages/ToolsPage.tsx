import { useState } from 'react'
import { ChevronDown, ChevronRight, Plug, Plus, Power, Trash2, Wrench } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { SelectField, TextAreaField, TextField } from '../components/ui/Field'
import { useAppData } from '../context/AppDataContext'
import type { ToolServer, ToolStatus, ToolTransport } from '../types'

const statusTone: Record<ToolStatus, 'success' | 'neutral' | 'danger'> = {
  connected: 'success',
  disconnected: 'neutral',
  error: 'danger',
}

export function ToolsPage() {
  const { tools, addTool, removeTool, toggleToolConnection } = useAppData()
  const [modalOpen, setModalOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Tool Registry"
        description="MCP servers the agent can connect to for external tool calls."
        action={
          <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Register MCP Server
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {tools.length === 0 ? (
          <EmptyState
            icon={<Plug size={20} />}
            title="No tools registered"
            description="Connect an MCP server to give the agent access to external tools."
            action={
              <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
                Register MCP Server
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
            <div className="grid grid-cols-[24px_1.6fr_1fr_1fr_0.8fr_140px] items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
              <span />
              <span>Server</span>
              <span>Transport</span>
              <span>Endpoint</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            {tools.map((tool) => (
              <ToolRow
                key={tool.id}
                tool={tool}
                expanded={expanded === tool.id}
                onToggleExpand={() => setExpanded(expanded === tool.id ? null : tool.id)}
                onToggleConnection={() => toggleToolConnection(tool.id)}
                onRemove={() => removeTool(tool.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AddToolModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={addTool} />
    </div>
  )
}

function ToolRow({
  tool,
  expanded,
  onToggleExpand,
  onToggleConnection,
  onRemove,
}: {
  tool: ToolServer
  expanded: boolean
  onToggleExpand: () => void
  onToggleConnection: () => void
  onRemove: () => void
}) {
  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <div className="grid grid-cols-[24px_1.6fr_1fr_1fr_0.8fr_140px] items-center gap-3 px-4 py-3">
        <button onClick={onToggleExpand} className="text-[var(--color-text-faint)] cursor-pointer">
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        <div>
          <p className="text-sm font-semibold text-[var(--color-text)]">{tool.name}</p>
          <p className="truncate text-xs text-[var(--color-text-muted)]">{tool.description}</p>
        </div>
        <span className="w-fit rounded-md bg-[var(--color-bg)] px-2 py-0.5 font-mono text-xs text-[var(--color-text-muted)]">
          {tool.transport}
        </span>
        <span className="truncate font-mono text-xs text-[var(--color-text-muted)]">{tool.endpoint}</span>
        <Badge tone={statusTone[tool.status]} dot>
          {tool.status}
        </Badge>
        <div className="flex justify-end gap-1">
          <button
            onClick={onToggleConnection}
            title={tool.status === 'connected' ? 'Disconnect' : 'Connect'}
            className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
          >
            <Power size={14} />
          </button>
          <button
            onClick={onRemove}
            title="Remove"
            className="rounded-md p-1.5 text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="bg-[var(--color-bg)] px-4 py-3 pl-11">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            <Wrench size={12} /> Exposed Tools ({tool.tools.length})
          </p>
          {tool.tools.length === 0 ? (
            <p className="text-xs text-[var(--color-text-faint)]">No tools discovered yet.</p>
          ) : (
            <div className="space-y-1.5">
              {tool.tools.map((t) => (
                <div key={t.name} className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs">
                  <span className="font-mono font-medium text-[var(--color-text)]">{t.name}</span>
                  <span className="text-[var(--color-text-faint)]">—</span>
                  <span className="text-[var(--color-text-muted)]">{t.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function AddToolModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (tool: Omit<ToolServer, 'id' | 'addedAt' | 'tools' | 'status'>) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [transport, setTransport] = useState<ToolTransport>('stdio')
  const [endpoint, setEndpoint] = useState('')

  function reset() {
    setName('')
    setDescription('')
    setTransport('stdio')
    setEndpoint('')
  }

  function handleSubmit() {
    if (!name.trim() || !endpoint.trim()) return
    onCreate({ name: name.trim(), description: description.trim(), transport, endpoint: endpoint.trim() })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Register MCP Server">
      <div className="space-y-4">
        <TextField label="Name" placeholder="e.g. Notion" value={name} onChange={(e) => setName(e.target.value)} />
        <TextAreaField
          label="Description"
          placeholder="What does this server provide access to?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <SelectField label="Transport" value={transport} onChange={(e) => setTransport(e.target.value as ToolTransport)}>
          <option value="stdio">stdio (local command)</option>
          <option value="sse">SSE</option>
          <option value="http">Streamable HTTP</option>
        </SelectField>
        <TextField
          label={transport === 'stdio' ? 'Command' : 'URL'}
          placeholder={transport === 'stdio' ? 'npx -y @modelcontextprotocol/server-…' : 'https://…'}
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => { reset(); onClose() }}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!name.trim() || !endpoint.trim()}>
            Register
          </Button>
        </div>
      </div>
    </Modal>
  )
}
