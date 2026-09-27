import { useMemo, useState } from 'react'
import { FileText, Plus, Search, Sparkles, Trash2, Zap } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Toggle } from '../components/ui/Toggle'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { SelectField, TextField } from '../components/ui/Field'
import { SkillDetailDrawer } from '../components/skills/SkillDetailDrawer'
import { useAppData } from '../context/AppDataContext'
import type { Skill, SkillCategory } from '../types'

const categories: { value: SkillCategory; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'coding', label: 'Coding' },
  { value: 'data', label: 'Data' },
  { value: 'communication', label: 'Communication' },
  { value: 'research', label: 'Research' },
]

const categoryTone: Record<SkillCategory, 'primary' | 'success' | 'warning' | 'neutral'> = {
  general: 'neutral',
  coding: 'primary',
  data: 'success',
  communication: 'warning',
  research: 'primary',
}

export function SkillsPage() {
  const { skills, addSkill, updateSkill, removeSkill, toggleSkill } = useAppData()
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | 'all'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [openSkillId, setOpenSkillId] = useState<string | null>(null)

  const filtered = useMemo(
    () =>
      skills.filter((s) => {
        const matchesQuery =
          s.name.toLowerCase().includes(query.toLowerCase()) ||
          s.trigger.toLowerCase().includes(query.toLowerCase())
        const matchesCategory = categoryFilter === 'all' || s.category === categoryFilter
        return matchesQuery && matchesCategory
      }),
    [skills, query, categoryFilter],
  )

  const openSkill = skills.find((s) => s.id === openSkillId) ?? null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Skills"
        description="SKILL.md instructions the agent can invoke automatically based on the conversation."
        action={
          <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Add Skill
          </Button>
        }
      />

      <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-white px-6 py-3">
        <div className="relative w-72">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-faint)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search skills…"
            className="w-full rounded-lg border border-[var(--color-border)] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
          />
        </div>
        <div className="flex gap-1.5">
          <FilterChip active={categoryFilter === 'all'} onClick={() => setCategoryFilter('all')}>
            All
          </FilterChip>
          {categories.map((c) => (
            <FilterChip key={c.value} active={categoryFilter === c.value} onClick={() => setCategoryFilter(c.value)}>
              {c.label}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Sparkles size={20} />}
            title="No skills found"
            description="Try adjusting your search or filters, or add a new skill for the agent to use."
            action={
              <Button variant="primary" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
                Add Skill
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onOpen={() => setOpenSkillId(skill.id)}
                onToggle={() => toggleSkill(skill.id)}
                onRemove={() => removeSkill(skill.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AddSkillModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={addSkill} />

      {openSkill && (
        <SkillDetailDrawer
          skill={openSkill}
          onClose={() => setOpenSkillId(null)}
          onSave={(patch) => updateSkill(openSkill.id, patch)}
          onDelete={() => {
            removeSkill(openSkill.id)
            setOpenSkillId(null)
          }}
          onToggle={() => toggleSkill(openSkill.id)}
        />
      )}
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
        active
          ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
          : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]'
      }`}
    >
      {children}
    </button>
  )
}

function SkillCard({
  skill,
  onOpen,
  onToggle,
  onRemove,
}: {
  skill: Skill
  onOpen: () => void
  onToggle: () => void
  onRemove: () => void
}) {
  return (
    <div
      onClick={onOpen}
      className="flex cursor-pointer flex-col rounded-xl border border-[var(--color-border)] bg-white p-4 transition-shadow hover:shadow-sm"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <Sparkles size={16} />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--color-text)]">{skill.name}</p>
            <Badge tone={categoryTone[skill.category]}>{skill.category}</Badge>
          </div>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle checked={skill.enabled} onChange={onToggle} label={`Toggle ${skill.name}`} />
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
        <span className="font-medium text-[var(--color-text)]">Trigger: </span>
        {skill.trigger}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
        <span className="flex items-center gap-3 text-xs text-[var(--color-text-faint)]">
          <span className="flex items-center gap-1">
            <Zap size={12} /> {skill.usageCount} runs
          </span>
          <span className="flex items-center gap-1">
            <FileText size={12} /> SKILL.md
          </span>
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] cursor-pointer"
        >
          <Trash2 size={13} /> Remove
        </button>
      </div>
    </div>
  )
}

function AddSkillModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (skill: Omit<Skill, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void
}) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState<SkillCategory>('general')
  const [trigger, setTrigger] = useState('')
  const [content, setContent] = useState('## Instructions\n\n')

  function reset() {
    setName('')
    setCategory('general')
    setTrigger('')
    setContent('## Instructions\n\n')
  }

  function handleSubmit() {
    if (!name.trim() || !trigger.trim()) return
    onCreate({
      name: name.trim(),
      category,
      trigger: trigger.trim(),
      enabled: true,
      content,
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Add Skill" width="max-w-xl">
      <div className="space-y-4">
        <TextField label="Name" placeholder="e.g. Invoice Parser" value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as SkillCategory)}>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Trigger condition"
          placeholder="When should the agent use this skill?"
          value={trigger}
          onChange={(e) => setTrigger(e.target.value)}
        />
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
            SKILL.md instructions (Markdown)
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={8}
            spellCheck={false}
            className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-white p-3 font-mono text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => { reset(); onClose() }}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!name.trim() || !trigger.trim()}>
            Add Skill
          </Button>
        </div>
      </div>
    </Modal>
  )
}
