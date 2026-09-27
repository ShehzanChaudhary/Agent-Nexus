import type { ReactNode } from 'react'
import clsx from 'clsx'

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'primary'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-gray-100 text-gray-600 border-gray-200',
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)] border-emerald-200',
  warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-amber-200',
  danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-red-200',
  primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary-border)]',
}

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        toneClasses[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={clsx('h-1.5 w-1.5 rounded-full', {
            'bg-gray-400': tone === 'neutral',
            'bg-emerald-500': tone === 'success',
            'bg-amber-500': tone === 'warning',
            'bg-red-500': tone === 'danger',
            'bg-indigo-500': tone === 'primary',
          })}
        />
      )}
      {children}
    </span>
  )
}
