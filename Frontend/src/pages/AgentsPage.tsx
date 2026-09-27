import { useState } from 'react'
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Power,
  Star,
  Trash2,
} from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { SelectField, TextAreaField, TextField } from '../components/ui/Field'
import { useAppData } from '../context/AppDataContext'
import { providerLabel } from '../lib/agentProviders'
import type { Agent, AgentConnectionStatus, AgentHeader, AgentProvider } from '../types'

const statusTone: Record<AgentConnectionStatus, 'success' | 'neutral' | 'danger'> = {
  connected: 'success',
  disconnected: 'neutral',
  error: 'danger',
}

function maskValue(value: string) {
  if (value.length <= 4) return '••••'
  return `${'•'.repeat(Math.max(4, value.length - 4))}${value.slice(-4)}`
}

export function AgentsPage() {
  const { agents, addAgent, removeAgent, toggleAgentConnection, setDefaultAgent } = useAppData()
  const [modalOpen, setModalOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Agents"
        description="Connect to agents hosted anywhere — AWS, Azure, OpenAI, or your own infrastructure."
        action={
          <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Connect Agent
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {agents.length === 0 ? (
          <EmptyState
            icon={<Bot size={20} />}
            title="No agents connected"
            description="Connect an agent hosted on AWS, Azure AI Foundry, OpenAI, or anywhere else by its endpoint."
            action={
              <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
                Connect Agent
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
            <div className="grid grid-cols-[24px_1.6fr_1.1fr_1.6fr_0.8fr_150px] items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
              <span />
              <span>Agent</span>
              <span>Provider</span>
              <span>Endpoint</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            {agents.map((agent) => (
              <AgentRow
                key={agent.id}
                agent={agent}
                expanded={expandedId === agent.id}
                onToggleExpand={() => setExpandedId(expandedId === agent.id ? null : agent.id)}
                onToggleConnection={() => toggleAgentConnection(agent.id)}
                onSetDefault={() => setDefaultAgent(agent.id)}
                onRemove={() => removeAgent(agent.id)}
              />
            ))}
          </div>
        )}
      </div>

      <ConnectAgentModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={addAgent} />
    </div>
  )
}

function AgentRow({
  agent,
  expanded,
  onToggleExpand,
  onToggleConnection,
  onSetDefault,
  onRemove,
}: {
  agent: Agent
  expanded: boolean
  onToggleExpand: () => void
  onToggleConnection: () => void
  onSetDefault: () => void
  onRemove: () => void
}) {
  const [revealHeaders, setRevealHeaders] = useState(false)

  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <div className="grid grid-cols-[24px_1.6fr_1.1fr_1.6fr_0.8fr_150px] items-center gap-3 px-4 py-3">
        <button onClick={onToggleExpand} className="text-[var(--color-text-faint)] cursor-pointer">
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold text-[var(--color-text)]">{agent.name}</p>
            {agent.isDefault && (
              <span title="Default agent for Chat">
                <Star size={12} className="fill-amber-400 text-amber-400" />
              </span>
            )}
          </div>
          <p className="truncate text-xs text-[var(--color-text-muted)]">{agent.description}</p>
        </div>
        <span className="w-fit rounded-md bg-[var(--color-bg)] px-2 py-0.5 text-xs text-[var(--color-text-muted)]">
          {providerLabel[agent.provider]}
        </span>
        <span className="truncate font-mono text-xs text-[var(--color-text-muted)]">{agent.endpoint}</span>
        <Badge tone={statusTone[agent.status]} dot>
          {agent.status}
        </Badge>
        <div className="flex justify-end gap-1">
          {!agent.isDefault && (
            <button
              onClick={onSetDefault}
              title="Set as default agent for Chat"
              className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            >
              <Star size={14} />
            </button>
          )}
          <button
            onClick={onToggleConnection}
            title={agent.status === 'connected' ? 'Disconnect' : 'Connect'}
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
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
              <KeyRound size={12} /> Request Headers ({agent.headers.length})
            </p>
            {agent.headers.length > 0 && (
              <button
                onClick={() => setRevealHeaders((v) => !v)}
                className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                {revealHeaders ? <EyeOff size={12} /> : <Eye size={12} />}
                {revealHeaders ? 'Hide values' : 'Reveal values'}
              </button>
            )}
          </div>
          {agent.headers.length === 0 ? (
            <p className="text-xs text-[var(--color-text-faint)]">No headers configured.</p>
          ) : (
            <div className="space-y-1.5">
              {agent.headers.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 font-mono text-xs"
                >
                  <span className="font-medium text-[var(--color-text)]">{h.key}</span>
                  <span className="text-[var(--color-text-faint)]">:</span>
                  <span className="text-[var(--color-text-muted)]">{revealHeaders ? h.value : maskValue(h.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ConnectAgentModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (agent: Omit<Agent, 'id' | 'createdAt' | 'status' | 'isDefault'>) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [provider, setProvider] = useState<AgentProvider>('azure-ai-foundry')
  const [endpoint, setEndpoint] = useState('')
  const [headers, setHeaders] = useState<AgentHeader[]>([{ id: 'h-1', key: '', value: '' }])

  function reset() {
    setName('')
    setDescription('')
    setProvider('azure-ai-foundry')
    setEndpoint('')
    setHeaders([{ id: 'h-1', key: '', value: '' }])
  }

  function updateHeader(id: string, patch: Partial<AgentHeader>) {
    setHeaders((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)))
  }

  function addHeaderRow() {
    setHeaders((prev) => [...prev, { id: `h-${prev.length + 1}-${Date.now()}`, key: '', value: '' }])
  }

  function removeHeaderRow(id: string) {
    setHeaders((prev) => prev.filter((h) => h.id !== id))
  }

  function handleSubmit() {
    if (!name.trim() || !endpoint.trim()) return
    onCreate({
      name: name.trim(),
      description: description.trim(),
      provider,
      endpoint: endpoint.trim(),
      headers: headers.filter((h) => h.key.trim()).map((h) => ({ ...h, key: h.key.trim(), value: h.value.trim() })),
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Connect Agent" width="max-w-xl">
      <div className="space-y-4">
        <TextField label="Name" placeholder="e.g. Support Assistant" value={name} onChange={(e) => setName(e.target.value)} />
        <TextAreaField
          label="Description"
          placeholder="What does this agent do?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <SelectField label="Hosted on" value={provider} onChange={(e) => setProvider(e.target.value as AgentProvider)}>
          <option value="azure-ai-foundry">Azure AI Foundry</option>
          <option value="aws-bedrock">AWS Bedrock</option>
          <option value="openai">OpenAI</option>
          <option value="custom">Custom / Self-hosted</option>
        </SelectField>
        <TextField
          label="Endpoint URL"
          placeholder="https://your-agent.example.com/invoke"
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Headers</label>
            <button
              onClick={addHeaderRow}
              className="flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] cursor-pointer"
            >
              <Plus size={12} /> Add header
            </button>
          </div>
          <div className="space-y-2">
            {headers.map((h) => (
              <div key={h.id} className="flex items-center gap-2">
                <input
                  value={h.key}
                  onChange={(e) => updateHeader(h.id, { key: e.target.value })}
                  placeholder="Authorization"
                  className="w-1/3 rounded-lg border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-xs text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
                />
                <input
                  value={h.value}
                  onChange={(e) => updateHeader(h.id, { value: e.target.value })}
                  placeholder="Bearer sk-…"
                  className="flex-1 rounded-lg border border-[var(--color-border)] bg-white px-2.5 py-1.5 font-mono text-xs text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
                />
                <button
                  onClick={() => removeHeaderRow(h.id)}
                  className="rounded-md p-1.5 text-[var(--color-text-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[var(--color-text-faint)]" />
          Credentials are stored locally in this browser only and are never sent anywhere but the endpoint above.
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => { reset(); onClose() }}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!name.trim() || !endpoint.trim()}>
            Connect
          </Button>
        </div>
      </div>
    </Modal>
  )
}
