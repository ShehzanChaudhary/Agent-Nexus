import { create } from "zustand";
import { auth, ApiError, setUnauthorizedHandler, type User } from "../lib/api";
import { useConversationStore } from "./conversationStore";

const TOKEN_KEY = "agenthub_token";

interface AuthState {
  user: User | null;
  status: "idle" | "loading" | "authenticated" | "unauthenticated";
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",
  error: null,

  hydrate: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      set({ status: "unauthenticated" });
      return;
    }
    set({ status: "loading" });
    try {
      const user = await auth.me();
      set({ user, status: "authenticated" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // The server said the token is invalid or expired: it is really dead
        localStorage.removeItem(TOKEN_KEY);
        set({ user: null, status: "unauthenticated" });
      } else {
        // Backend down, CORS, 500: we don't know the token is bad, so keep it
        set({ user: null, status: "unauthenticated", error: (err as Error).message });
      }
    }
  },

  login: async (email, password) => {
    set({ status: "loading", error: null });
    try {
      const { user, token } = await auth.login({ email, password });
      localStorage.setItem(TOKEN_KEY, token);
      set({ user, status: "authenticated" });
    } catch (err) {
      set({ status: "unauthenticated", error: (err as Error).message });
      throw err;
    }
  },

  signup: async (email, password) => {
    set({ status: "loading", error: null });
    try {
      const { user, token } = await auth.signup({ email, password });
      localStorage.setItem(TOKEN_KEY, token);
      set({ user, status: "authenticated" });
    } catch (err) {
      set({ status: "unauthenticated", error: (err as Error).message });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    // the next person to log in on this tab must not see this user's chats
    useConversationStore.getState().reset();
    set({ user: null, status: "unauthenticated" });
  },

  clearError: () => set({ error: null }),
}));

setUnauthorizedHandler(() => useAuthStore.getState().logout());