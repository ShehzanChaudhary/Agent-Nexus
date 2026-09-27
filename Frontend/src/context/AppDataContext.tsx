import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { initialAgents, initialSkills, initialTools } from '../data/mock'
import type { Agent, Skill, ToolServer } from '../types'

function usePersistedState<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // ignore persistence failures (e.g. private browsing quota)
    }
  }, [key, state])

  return [state, setState] as const
}

interface AppDataContextValue {
  skills: Skill[]
  addSkill: (skill: Omit<Skill, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void
  updateSkill: (id: string, patch: Partial<Skill>) => void
  removeSkill: (id: string) => void
  toggleSkill: (id: string) => void

  tools: ToolServer[]
  addTool: (tool: Omit<ToolServer, 'id' | 'addedAt' | 'tools' | 'status'>) => void
  removeTool: (id: string) => void
  toggleToolConnection: (id: string) => void

  agents: Agent[]
  addAgent: (agent: Omit<Agent, 'id' | 'createdAt' | 'status' | 'isDefault'>) => void
  updateAgent: (id: string, patch: Partial<Agent>) => void
  removeAgent: (id: string) => void
  toggleAgentConnection: (id: string) => void
  setDefaultAgent: (id: string) => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [skills, setSkills] = usePersistedState<Skill[]>('agenthub.skills.v2', initialSkills)
  const [tools, setTools] = usePersistedState<ToolServer[]>('agenthub.tools', initialTools)
  const [agents, setAgents] = usePersistedState<Agent[]>('agenthub.agents.v2', initialAgents)

  const value: AppDataContextValue = {
    skills,
    addSkill: (skill) =>
      setSkills((prev) => {
        const now = new Date().toISOString()
        return [
          {
            ...skill,
            id: makeId('skill'),
            slug: slugify(skill.name),
            usageCount: 0,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]
      }),
    updateSkill: (id, patch) =>
      setSkills((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, ...patch, updatedAt: patch.updatedAt ?? new Date().toISOString() } : s,
        ),
      ),
    removeSkill: (id) => setSkills((prev) => prev.filter((s) => s.id !== id)),
    toggleSkill: (id) =>
      setSkills((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))),

    tools,
    addTool: (tool) =>
      setTools((prev) => [
        {
          ...tool,
          id: makeId('tool'),
          status: 'connected',
          tools: [],
          addedAt: new Date().toISOString(),
        },
        ...prev,
      ]),
    removeTool: (id) => setTools((prev) => prev.filter((t) => t.id !== id)),
    toggleToolConnection: (id) =>
      setTools((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, status: t.status === 'connected' ? 'disconnected' : 'connected' }
            : t,
        ),
      ),

    agents,
    addAgent: (agent) =>
      setAgents((prev) => [
        {
          ...agent,
          id: makeId('agent'),
          status: 'connected',
          isDefault: prev.length === 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]),
    updateAgent: (id, patch) =>
      setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a))),
    removeAgent: (id) =>
      setAgents((prev) => {
        const next = prev.filter((a) => a.id !== id)
        const removedWasDefault = prev.find((a) => a.id === id)?.isDefault
        if (removedWasDefault && next.length > 0 && !next.some((a) => a.isDefault)) {
          next[0] = { ...next[0], isDefault: true }
        }
        return next
      }),
    toggleAgentConnection: (id) =>
      setAgents((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, status: a.status === 'connected' ? 'disconnected' : 'connected' }
            : a,
        ),
      ),
    setDefaultAgent: (id) =>
      setAgents((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id }))),
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
