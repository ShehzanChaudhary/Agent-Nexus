// Points at your backend. Set VITE_API_URL in a .env file, e.g.
// VITE_API_URL=https://api.agenthub.dev
const API_URL = import.meta.env.VITE_API_URL ?? "";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem("agenthub_token");
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.message ?? `Request failed (${res.status})`, res.status);
  }
  return res.json();
}

// --- Local fallback store, used only when no backend is reachable yet ---
// This keeps /auth/signup, /auth/login, /auth/me fully working out of the box
// so the UI can be reviewed before the real API is wired up.
const LOCAL_USERS_KEY = "agenthub_local_users";

function readLocalUsers(): Record<string, { user: User; password: string }> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeLocalUsers(data: Record<string, { user: User; password: string }>) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(data));
}

function localDelay<T>(value: T, ms = 550): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export const auth = {
  async signup(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
    if (API_URL) {
      return request<AuthResponse>("/auth/signup", { method: "POST", body: JSON.stringify(input) });
    }
    const users = readLocalUsers();
    if (users[input.email]) {
      throw new ApiError("An account with this email already exists.");
    }
    const user: User = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      role: "Workspace Admin",
      createdAt: new Date().toISOString(),
    };
    users[input.email] = { user, password: input.password };
    writeLocalUsers(users);
    return localDelay({ user, token: `local.${user.id}` });
  },

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    if (API_URL) {
      return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(input) });
    }
    const users = readLocalUsers();
    const record = users[input.email];
    if (!record || record.password !== input.password) {
      throw new ApiError("That email and password combination doesn't match our records.");
    }
    return localDelay({ user: record.user, token: `local.${record.user.id}` });
  },

  async me(): Promise<User> {
    if (API_URL) {
      return request<User>("/auth/me");
    }
    const token = localStorage.getItem("agenthub_token");
    if (!token) throw new ApiError("Not authenticated", 401);
    const users = readLocalUsers();
    const match = Object.values(users).find((r) => `local.${r.user.id}` === token);
    if (!match) throw new ApiError("Session expired", 401);
    return localDelay(match.user, 200);
  },
};

export { ApiError };
