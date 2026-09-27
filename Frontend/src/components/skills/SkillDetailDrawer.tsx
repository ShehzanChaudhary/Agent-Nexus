import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Download, FileText, Pencil, Trash2, X } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { Toggle } from '../ui/Toggle'
import { Button } from '../ui/Button'
import type { Skill, SkillCategory } from '../../types'

const categoryTone: Record<SkillCategory, 'primary' | 'success' | 'warning' | 'neutral'> = {
  general: 'neutral',
  coding: 'primary',
  data: 'success',
  communication: 'warning',
  research: 'primary',
}

function buildSkillFile(skill: Skill, content: string) {
  return `---
name: ${skill.name}
category: ${skill.category}
trigger: ${skill.trigger}
---

${content}
`
}

export function SkillDetailDrawer({
  skill,
  onClose,
  onSave,
  onDelete,
  onToggle,
}: {
  skill: Skill
  onClose: () => void
  onSave: (patch: { content: string }) => void
  onDelete: () => void
  onToggle: () => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(skill.content)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    setDraft(skill.content)
    setIsEditing(false)
    setConfirmingDelete(false)
  }, [skill.id])

  function handleDownload() {
    const fileContent = buildSkillFile(skill, isEditing ? draft : skill.content)
    const blob = new Blob([fileContent], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${skill.slug}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleSave() {
    onSave({ content: draft })
    setIsEditing(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-2xl flex-col border-l border-[var(--color-border)] bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-[var(--color-border)] px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <FileText size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--color-text)]">{skill.name}</h2>
                <Badge tone={categoryTone[skill.category]}>{skill.category}</Badge>
              </div>
              <p className="mt-0.5 font-mono text-xs text-[var(--color-text-faint)]">skills/{skill.slug}/SKILL.md</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Toggle checked={skill.enabled} onChange={onToggle} label={`Toggle ${skill.name}`} />
            <button onClick={onClose} className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] cursor-pointer">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="space-y-2.5 border-b border-[var(--color-border)] px-6 py-3">
          <div className="flex items-center justify-end gap-1.5">
            {isEditing ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDraft(skill.content)
                    setIsEditing(false)
                  }}
                >
                  Cancel
                </Button>
                <Button size="sm" variant="primary" onClick={handleSave}>
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" icon={<Pencil size={13} />} onClick={() => setIsEditing(true)}>
                  Edit
                </Button>
                <Button size="sm" variant="secondary" icon={<Download size={13} />} onClick={handleDownload}>
                  Download
                </Button>
                {confirmingDelete ? (
                  <>
                    <span className="text-xs text-[var(--color-text-muted)]">Delete this skill?</span>
                    <Button size="sm" variant="secondary" onClick={() => setConfirmingDelete(false)}>
                      No
                    </Button>
                    <Button size="sm" variant="danger" onClick={onDelete}>
                      Yes, delete
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="danger" icon={<Trash2 size={13} />} onClick={() => setConfirmingDelete(true)}>
                    Delete
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="rounded-lg bg-[var(--color-bg)] px-3 py-1.5 text-xs text-[var(--color-text-muted)]">
            <span className="font-medium text-[var(--color-text)]">Trigger: </span>
            {skill.trigger}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isEditing ? (
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="h-full min-h-[400px] w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 font-mono text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
              spellCheck={false}
            />
          ) : (
            <article className="prose prose-sm max-w-none prose-headings:text-[var(--color-text)] prose-p:text-[var(--color-text)] prose-li:text-[var(--color-text)] prose-strong:text-[var(--color-text)] prose-code:text-[var(--color-primary)] prose-pre:bg-[var(--color-bg)] prose-pre:border prose-pre:border-[var(--color-border)]">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{skill.content}</ReactMarkdown>
            </article>
          )}
        </div>
      </div>
    </div>
  )
}
