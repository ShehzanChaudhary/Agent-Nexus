export type SkillCategory =
  | 'general'
  | 'coding'
  | 'data'
  | 'communication'
  | 'research'

export interface Skill {
  id: string
  slug: string
  name: string
  category: SkillCategory
  trigger: string
  enabled: boolean
  usageCount: number
  createdAt: string
  updatedAt: string
  /** Raw markdown body of this skill's SKILL.md instructions. */
  content: string
}

export type ToolTransport = 'stdio' | 'sse' | 'http'
export type ToolStatus = 'connected' | 'disconnected' | 'error'

export interface McpToolDefinition {
  name: string
  description: string
}

export interface ToolServer {
  id: string
  name: string
  description: string
  transport: ToolTransport
  endpoint: string
  status: ToolStatus
  tools: McpToolDefinition[]
  addedAt: string
}

export type AgentProvider = 'aws-bedrock' | 'azure-ai-foundry' | 'openai' | 'custom'
export type AgentConnectionStatus = 'connected' | 'disconnected' | 'error'

export interface AgentHeader {
  id: string
  key: string
  value: string
}

export interface Agent {
  id: string
  name: string
  description: string
  provider: AgentProvider
  endpoint: string
  headers: AgentHeader[]
  status: AgentConnectionStatus
  isDefault: boolean
  createdAt: string
}

export type ChatRole = 'user' | 'agent'

export interface ToolCallEvent {
  id: string
  name: string
  status: 'running' | 'success' | 'error'
  summary: string
}

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  timestamp: string
  toolCalls?: ToolCallEvent[]
}
