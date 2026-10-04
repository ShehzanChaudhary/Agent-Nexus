import { create } from "zustand";
import { conversations as conversationsApi, type Conversation } from "../lib/api";

interface ConversationState {
  items: Conversation[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  load: () => Promise<void>;
  add: (c: Conversation) => void;
  remove: (id: string) => Promise<void>;
  reset: () => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  items: [],
  status: "idle",
  error: null,

  reset: () => set({ items: [], status: "idle", error: null }),

  load: async () => {
    // on a refresh keep the current list on screen instead of flashing "Loading"
    if (get().items.length === 0) set({ status: "loading" });
    set({ error: null });
    try {
      const items = await conversationsApi.list();
      set({ items, status: "ready" });
    } catch (err) {
      set({ status: "error", error: (err as Error).message });
    }
  },

  // Used when a brand-new chat starts, so it appears at the top without refetching
  add: (c) =>
    set((s) => (s.items.some((i) => i.id === c.id) ? s : { items: [c, ...s.items] })),

  remove: async (id) => {
    try {
      await conversationsApi.remove(id);
      set((s) => ({ items: s.items.filter((i) => i.id !== id), error: null }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },
}));