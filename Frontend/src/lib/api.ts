// Backend base URL. Set VITE_API_URL in frontend/.env, e.g.
// VITE_API_URL=http://localhost:8000
// Empty = same origin (works later with a Vite proxy).
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "agenthub_token";

// ---------- Wire format: exactly what FastAPI sends (snake_case) ----------
interface UserWire {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

interface TokenWire {
  access_token: string;
  token_type: string;
  user: UserWire;
}

// ---------- Shapes the rest of the frontend uses ----------
export interface User {
  id: string;
  email: string;
  name: string; // derived from the email for now: the backend has no name field
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

// MySQL DATETIME is naive UTC, so FastAPI sends "2026-10-03T06:04:56" with no offset.
// JS would parse that as LOCAL time, so we mark it as UTC explicitly.
function asUtcIso(s: string): string {
  return /(Z|[+-]\d{2}:\d{2})$/.test(s) ? s : `${s}Z`;
}

function toUser(w: UserWire): User {
  return {
    id: w.id,
    email: w.email,
    name: w.email.split("@")[0],
    isActive: w.is_active,
    createdAt: asUtcIso(w.created_at),
  };
}

// Backend errors are { detail: "text" } or, for 422, { detail: [{ field, message }] }
function errorMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((d: { field?: string; message?: string }) => {
        const field = (d.field ?? "").replace(/^(body|query)\.?/, "");
        const message = (d.message ?? String(d)).replace(/^Value error, /, "");
        return field ? `${field}: ${message}` : message;
      })
      .join(" · ");
  }
  return `Request failed (${status})`;
}

// Set by the auth store: any 401 on a logged-in request (expired token) signs the user out
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

// Single place that talks to the network: adds the token, turns failures into ApiError
async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem(TOKEN_KEY);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err; // user cancelled
    throw new ApiError("Can't reach the server. Check that the backend is running and CORS allows this origin.");
  }
  if (!res.ok) {
    // /auth/* answers 401 for a wrong password, which is not an expired session
    if (res.status === 401 && token && !path.startsWith("/auth/")) onUnauthorized?.();
    const body = await res.json().catch(() => ({}));
    throw new ApiError(errorMessage(body, res.status), res.status);
  }
  return res;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await send(path, init);
  return res.json();
}

// ---------- Auth ----------
export const auth = {
  // `name` is accepted so the current form keeps compiling, but it is NOT sent:
  // the backend has no name field and rejects unknown fields (extra="forbid").
  async signup(input: { name?: string; email: string; password: string }): Promise<AuthResponse> {
    const data = await request<TokenWire>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email: input.email, password: input.password }),
    });
    return { user: toUser(data.user), token: data.access_token };
  },

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const data = await request<TokenWire>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: input.email, password: input.password }),
    });
    return { user: toUser(data.user), token: data.access_token };
  },

  async me(): Promise<User> {
    return toUser(await request<UserWire>("/auth/me"));
  },
};

// ---------- Chat streaming (SSE over POST) ----------
export interface ChatRequest {
  message: string;
  conversation_id?: string; // omit = new chat
  agent_id?: string; // only for a new chat, never together with conversation_id
}

export type ErrorCode = "llm_error" | "tool_error" | "agent_error" | "rate_limited" | "internal_error";

export type StreamEvent =
  | { type: "conversation"; conversation_id: string }
  | { type: "token"; text: string }
  | { type: "tool_call_started"; call_id: string; tool_name: string; arguments: Record<string, unknown> }
  | { type: "tool_call_finished"; call_id: string; tool_name: string; status: "success" | "error" | "timeout"; duration_ms: number }
  | { type: "done"; conversation_id: string; message_id: string }
  | { type: "error"; code: ErrorCode; message: string };

function parseFrame(frame: string): StreamEvent | null {
  const dataLines: string[] = [];
  for (const line of frame.split("\n")) {
    if (line.startsWith(":")) continue; // keep-alive comment
    if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
  }
  if (dataLines.length === 0) return null;
  try {
    return JSON.parse(dataLines.join("\n")) as StreamEvent;
  } catch {
    return null;
  }
}

export async function streamChat(
  body: ChatRequest,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await send("/chat", {
    method: "POST",
    headers: { Accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.body) throw new ApiError("The server sent an empty response.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, "\n");

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const event = parseFrame(frame);
      if (event) onEvent(event);
    }
  }
}

// ---------- Conversations ----------
interface ToolCallWire {
  id: string;
  name: string;
  arguments: string; // JSON text, exactly as the model produced it
}

interface MessageWire {
  id: string;
  position: number;
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls: ToolCallWire[] | null;
  tool_call_id: string | null;
  tool_name: string | null;
  created_at: string;
}

interface ConversationWire {
  id: string;
  title: string | null;
  agent_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ConversationDetailWire extends ConversationWire {
  messages: MessageWire[];
}

export interface Conversation {
  id: string;
  title: string;
  agentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  position: number;
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  toolCalls: ToolCallWire[] | null;
  toolCallId: string | null;
  toolName: string | null;
  createdAt: string;
}

export interface ConversationDetail extends Conversation {
  messages: ConversationMessage[];
}

function toConversation(w: ConversationWire): Conversation {
  return {
    id: w.id,
    title: w.title?.trim() || "Untitled chat",
    agentId: w.agent_id,
    createdAt: asUtcIso(w.created_at),
    updatedAt: asUtcIso(w.updated_at),
  };
}

function toConversationMessage(w: MessageWire): ConversationMessage {
  return {
    id: w.id,
    position: w.position,
    role: w.role,
    content: w.content,
    toolCalls: w.tool_calls,
    toolCallId: w.tool_call_id,
    toolName: w.tool_name,
    createdAt: asUtcIso(w.created_at),
  };
}

export const conversations = {
  async list(params?: { offset?: number; limit?: number }): Promise<Conversation[]> {
    const qs = new URLSearchParams();
    if (params?.offset) qs.set("offset", String(params.offset));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();
    // no trailing slash before "?": FastAPI would answer with a redirect
    const data = await request<ConversationWire[]>(`/conversations${query ? `?${query}` : ""}`);
    return data.map(toConversation);
  },

  async get(id: string): Promise<ConversationDetail> {
    const data = await request<ConversationDetailWire>(`/conversations/${id}`);
    return { ...toConversation(data), messages: data.messages.map(toConversationMessage) };
  },

  async remove(id: string): Promise<void> {
    await send(`/conversations/${id}`, { method: "DELETE" }); // 204, no body to parse
  },
};

// ---------- Skills ----------
interface SkillWire {
  id: string;
  name: string;
  category: string;
  trigger_condition: string;
  is_enabled: boolean;
  run_count: number;
  created_at: string;
  updated_at: string;
}

interface SkillDetailWire extends SkillWire {
  instructions: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  trigger: string;
  enabled: boolean;
  runs: number;
  createdAt: string;
  updatedAt: string;
}

export interface SkillInput {
  name: string;
  category: string; // lowercase, must match a backend SkillCategory value
  trigger: string;
  instructions: string;
}

function toSkill(w: SkillWire): Skill {
  return {
    id: w.id,
    name: w.name,
    category: w.category,
    trigger: w.trigger_condition,
    enabled: w.is_enabled,
    runs: w.run_count,
    createdAt: asUtcIso(w.created_at),
    updatedAt: asUtcIso(w.updated_at),
  };
}

export const skills = {
  async list(): Promise<Skill[]> {
    // 200 is the most the backend returns in one page
    const data = await request<SkillWire[]>("/skills?limit=200");
    return data.map(toSkill);
  },

  async create(input: SkillInput): Promise<Skill> {
    const data = await request<SkillDetailWire>("/skills", {
      method: "POST",
      body: JSON.stringify({
        name: input.name,
        category: input.category,
        trigger_condition: input.trigger,
        instructions: input.instructions,
        is_enabled: true,
      }),
    });
    return toSkill(data);
  },

  async setEnabled(id: string, enabled: boolean): Promise<Skill> {
    const data = await request<SkillDetailWire>(`/skills/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_enabled: enabled }),
    });
    return toSkill(data);
  },

  async remove(id: string): Promise<void> {
    await send(`/skills/${id}`, { method: "DELETE" }); // 204, no body
  },
};

// ---------- Tools (MCP servers) ----------
export type McpTransport = "stdio" | "sse" | "http";
export type McpStatus = "connected" | "disconnected" | "error";

interface McpServerWire {
  id: string;
  name: string;
  description: string | null;
  transport: McpTransport;
  command: string | null;
  url: string | null;
  secrets: Record<string, string>; // values are always masked by the backend
  status: McpStatus;
  last_error: string | null;
  tools: { name: string; description: string | null }[];
  created_at: string;
  updated_at: string;
}

export interface McpTool {
  name: string;
  description: string | null;
}

export interface McpServer {
  id: string;
  name: string;
  description: string | null;
  transport: McpTransport;
  endpoint: string; // the command for stdio, the URL for sse/http
  secretKeys: string[]; // names only: the backend never sends the values
  status: McpStatus;
  lastError: string | null;
  tools: McpTool[];
  createdAt: string;
  updatedAt: string;
}

export interface McpServerInput {
  name: string;
  description?: string;
  transport: McpTransport;
  endpoint: string;
  secrets: Record<string, string>;
}

function toMcpServer(w: McpServerWire): McpServer {
  return {
    id: w.id,
    name: w.name,
    description: w.description,
    transport: w.transport,
    endpoint: (w.transport === "stdio" ? w.command : w.url) ?? "",
    secretKeys: Object.keys(w.secrets ?? {}),
    status: w.status,
    lastError: w.last_error,
    tools: w.tools ?? [],
    createdAt: asUtcIso(w.created_at),
    updatedAt: asUtcIso(w.updated_at),
  };
}

export const mcpServers = {
  async list(): Promise<McpServer[]> {
    const data = await request<McpServerWire[]>("/tools?limit=200");
    return data.map(toMcpServer);
  },

  async get(id: string): Promise<McpServer> {
    return toMcpServer(await request<McpServerWire>(`/tools/${id}`));
  },

  async create(input: McpServerInput): Promise<McpServer> {
    const body = {
      name: input.name,
      description: input.description || undefined,
      transport: input.transport,
      // the backend rejects "url" for stdio and "command" for sse/http, so send only one
      ...(input.transport === "stdio" ? { command: input.endpoint } : { url: input.endpoint }),
      secrets: input.secrets,
    };
    return toMcpServer(await request<McpServerWire>("/tools", { method: "POST", body: JSON.stringify(body) }));
  },

  // connect can take a while: stdio starts a process (npx may download a package first)
  async connect(id: string): Promise<McpServer> {
    return toMcpServer(await request<McpServerWire>(`/tools/${id}/connect`, { method: "POST" }));
  },

  async disconnect(id: string): Promise<McpServer> {
    return toMcpServer(await request<McpServerWire>(`/tools/${id}/disconnect`, { method: "POST" }));
  },

  async remove(id: string): Promise<void> {
    await send(`/tools/${id}`, { method: "DELETE" }); // 204, no body
  },
};

// ---------- Agents ----------
export type AgentProvider = "azure_ai_foundry" | "aws_bedrock" | "openai" | "custom";
export type AgentStatus = "connected" | "disconnected" | "error";

// value = what the backend stores, label = what the UI shows
export const AGENT_PROVIDERS: { value: AgentProvider; label: string }[] = [
  { value: "azure_ai_foundry", label: "Azure AI Foundry" },
  { value: "aws_bedrock", label: "AWS Bedrock" },
  { value: "openai", label: "OpenAI" },
  { value: "custom", label: "Custom / Self-hosted" },
];

interface AgentWire {
  id: string;
  name: string;
  description: string | null;
  provider: AgentProvider;
  endpoint_url: string;
  headers: Record<string, string>; // values are always masked by the backend
  status: AgentStatus;
  last_error: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string | null;
  provider: AgentProvider;
  endpoint: string;
  headerKeys: string[]; // names only: the backend never sends the values
  status: AgentStatus;
  lastError: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgentInput {
  name: string;
  description?: string;
  provider: AgentProvider;
  endpoint: string;
  headers: Record<string, string>;
}

function toAgent(w: AgentWire): Agent {
  return {
    id: w.id,
    name: w.name,
    description: w.description,
    provider: w.provider,
    endpoint: w.endpoint_url,
    headerKeys: Object.keys(w.headers ?? {}),
    status: w.status,
    lastError: w.last_error,
    isDefault: w.is_default,
    createdAt: asUtcIso(w.created_at),
    updatedAt: asUtcIso(w.updated_at),
  };
}

export const agents = {
  async list(): Promise<Agent[]> {
    const data = await request<AgentWire[]>("/agents?limit=200");
    return data.map(toAgent);
  },

  async get(id: string): Promise<Agent> {
    return toAgent(await request<AgentWire>(`/agents/${id}`));
  },

  async create(input: AgentInput): Promise<Agent> {
    const body = {
      name: input.name,
      description: input.description || undefined,
      provider: input.provider,
      endpoint_url: input.endpoint,
      headers: input.headers,
    };
    return toAgent(await request<AgentWire>("/agents", { method: "POST", body: JSON.stringify(body) }));
  },

  async connect(id: string): Promise<Agent> {
    return toAgent(await request<AgentWire>(`/agents/${id}/connect`, { method: "POST" }));
  },

  async disconnect(id: string): Promise<Agent> {
    return toAgent(await request<AgentWire>(`/agents/${id}/disconnect`, { method: "POST" }));
  },

  async setDefault(id: string, value: boolean): Promise<Agent> {
    return toAgent(
      await request<AgentWire>(`/agents/${id}`, { method: "PATCH", body: JSON.stringify({ is_default: value }) })
    );
  },

  async remove(id: string): Promise<void> {
    await send(`/agents/${id}`, { method: "DELETE" }); // 204, no body
  },
};