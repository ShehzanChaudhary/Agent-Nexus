import { create } from "zustand";
import { skills as skillsApi, type Skill, type SkillInput } from "../lib/api";

interface SkillState {
  items: Skill[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null; // the list could not be loaded
  actionError: string | null; // a toggle or remove failed
  busyIds: string[]; // skills with a request in flight
  load: () => Promise<void>;
  create: (input: SkillInput) => Promise<void>;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearActionError: () => void;
}

export const useSkillStore = create<SkillState>((set, get) => ({
  items: [],
  status: "idle",
  error: null,
  actionError: null,
  busyIds: [],

  load: async () => {
    if (get().items.length === 0) set({ status: "loading" });
    set({ error: null });
    try {
      const fetched = await skillsApi.list();
      // newest first, name as the tiebreaker, so the order never shuffles on refresh
      const items = [...fetched].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.name.localeCompare(b.name)
      );
      set({ items, status: "ready" });
    } catch (err) {
      set({ status: "error", error: (err as Error).message });
    }
  },

  // Throws on failure: the modal shows the message and stays open
  create: async (input) => {
    const created = await skillsApi.create(input);
    set((s) => ({ items: [created, ...s.items] }));
  },

  // Optimistic: flip right away, roll back if the server says no
  toggle: async (id) => {
    const current = get().items.find((s) => s.id === id);
    if (!current || get().busyIds.includes(id)) return;
    const previous = current.enabled;

    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, enabled: !previous } : i)),
      busyIds: [...s.busyIds, id],
      actionError: null,
    }));
    try {
      const updated = await skillsApi.setEnabled(id, !previous);
      set((s) => ({
        items: s.items.map((i) => (i.id === id ? updated : i)),
        busyIds: s.busyIds.filter((x) => x !== id),
      }));
    } catch (err) {
      set((s) => ({
        items: s.items.map((i) => (i.id === id ? { ...i, enabled: previous } : i)),
        busyIds: s.busyIds.filter((x) => x !== id),
        actionError: (err as Error).message,
      }));
    }
  },

  // Not optimistic: the card only disappears once the server confirmed
  remove: async (id) => {
    if (get().busyIds.includes(id)) return;
    set((s) => ({ busyIds: [...s.busyIds, id], actionError: null }));
    try {
      await skillsApi.remove(id);
      set((s) => ({
        items: s.items.filter((i) => i.id !== id),
        busyIds: s.busyIds.filter((x) => x !== id),
      }));
    } catch (err) {
      set((s) => ({
        busyIds: s.busyIds.filter((x) => x !== id),
        actionError: (err as Error).message,
      }));
    }
  },

  clearActionError: () => set({ actionError: null }),
}));