import type { ReactNode } from 'react'

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-white px-6 py-4">
      <div>
        <h1 className="text-base font-semibold text-[var(--color-text)]">{title}</h1>
        {description && (
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}
