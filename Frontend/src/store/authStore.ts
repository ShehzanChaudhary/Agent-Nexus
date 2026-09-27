import { create } from "zustand";
import { auth, type User } from "../lib/api";

interface AuthState {
  user: User | null;
  status: "idle" | "loading" | "authenticated" | "unauthenticated";
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",
  error: null,

  hydrate: async () => {
    const token = localStorage.getItem("agenthub_token");
    if (!token) {
      set({ status: "unauthenticated" });
      return;
    }
    set({ status: "loading" });
    try {
      const user = await auth.me();
      set({ user, status: "authenticated" });
    } catch {
      localStorage.removeItem("agenthub_token");
      set({ status: "unauthenticated", user: null });
    }
  },

  login: async (email, password) => {
    set({ status: "loading", error: null });
    try {
      const { user, token } = await auth.login({ email, password });
      localStorage.setItem("agenthub_token", token);
      set({ user, status: "authenticated" });
    } catch (err) {
      set({ status: "unauthenticated", error: (err as Error).message });
      throw err;
    }
  },

  signup: async (name, email, password) => {
    set({ status: "loading", error: null });
    try {
      const { user, token } = await auth.signup({ name, email, password });
      localStorage.setItem("agenthub_token", token);
      set({ user, status: "authenticated" });
    } catch (err) {
      set({ status: "unauthenticated", error: (err as Error).message });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem("agenthub_token");
    set({ user: null, status: "unauthenticated" });
  },

  clearError: () => set({ error: null }),
}));
