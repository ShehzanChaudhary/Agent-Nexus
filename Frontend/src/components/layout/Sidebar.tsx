import { NavLink } from 'react-router-dom'
import { Bot, MessageSquare, Plug, Sparkles, Workflow } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { to: '/', label: 'Chat', icon: MessageSquare, end: true },
  { to: '/skills', label: 'Skills', icon: Sparkles },
  { to: '/tools', label: 'Tool Registry', icon: Plug },
  { to: '/agents', label: 'Agents', icon: Bot },
]

export function Sidebar() {
  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-white">
      <div className="flex h-14 items-center gap-2 border-b border-[var(--color-border)] px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
          <Workflow size={16} />
        </div>
        <span className="text-sm font-semibold text-[var(--color-text)]">AgentHub</span>
      </div>

      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]',
              )
            }
          >
            <Icon size={17} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--color-border)] p-3">
        <div className="flex items-center gap-2 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
            PS
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--color-text)]">Prince Singhal</p>
            <p className="truncate text-xs text-[var(--color-text-muted)]">Workspace Admin</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
