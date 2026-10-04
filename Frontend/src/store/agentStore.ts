import { create } from "zustand";
import { agents as api, type Agent, type AgentInput } from "../lib/api";

type BusyAction = "connect" | "disconnect" | "delete" | "default";

interface AgentState {
  items: Agent[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null; // the list could not be loaded
  actionError: string | null; // a connect, disconnect, default or delete failed
  busy: Record<string, BusyAction>; // agents with a request in flight
  load: () => Promise<void>;
  create: (input: AgentInput) => Promise<void>;
  connect: (id: string) => Promise<void>;
  disconnect: (id: string) => Promise<void>;
  setDefault: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearActionError: () => void;
}

const newestFirst = (list: Agent[]) =>
  [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.name.localeCompare(b.name));

const replaceItem = (items: Agent[], updated: Agent) => items.map((i) => (i.id === updated.id ? updated : i));

const withBusy = (busy: Record<string, BusyAction>, id: string, action: BusyAction) => ({ ...busy, [id]: action });

const withoutBusy = (busy: Record<string, BusyAction>, id: string) => {
  const next = { ...busy };
  delete next[id];
  return next;
};

export const useAgentStore = create<AgentState>((set, get) => {
  async function switchConnection(id: string, action: "connect" | "disconnect") {
    if (get().busy[id]) return;
    set((s) => ({ busy: withBusy(s.busy, id, action), actionError: null }));
    try {
      const updated = await api[action](id);
      set((s) => ({
        items: replaceItem(s.items, updated),
        busy: withoutBusy(s.busy, id),
        // the backend may answer 200 with status "error": surface why
        actionError:
          updated.status === "error" ? `${updated.name}: ${updated.lastError ?? "connection failed"}` : null,
      }));
    } catch (err) {
      // The server may have stored the failure (status + last_error) before replying, so ask for its real state
      const fresh = await api.get(id).catch(() => null);
      set((s) => ({
        items: fresh ? replaceItem(s.items, fresh) : s.items,
        busy: withoutBusy(s.busy, id),
        actionError: (err as Error).message,
      }));
    }
  }

  return {
    items: [],
    status: "idle",
    error: null,
    actionError: null,
    busy: {},

    load: async () => {
      if (get().items.length === 0) set({ status: "loading" });
      set({ error: null });
      try {
        set({ items: newestFirst(await api.list()), status: "ready" });
      } catch (err) {
        set({ status: "error", error: (err as Error).message });
      }
    },

    // Throws on failure: the modal shows the message and stays open
    create: async (input) => {
      const created = await api.create(input);
      set((s) => ({ items: [created, ...s.items] }));
    },

    connect: (id) => switchConnection(id, "connect"),
    disconnect: (id) => switchConnection(id, "disconnect"),

    setDefault: async (id) => {
      const current = get().items.find((a) => a.id === id);
      if (!current || get().busy[id]) return;
      set((s) => ({ busy: withBusy(s.busy, id, "default"), actionError: null }));
      try {
        await api.setDefault(id, !current.isDefault);
        // The server decides what "default" means for the other agents, so take its word for the whole list
        const fresh = await api.list();
        set((s) => ({ items: newestFirst(fresh), busy: withoutBusy(s.busy, id) }));
      } catch (err) {
        set((s) => ({ busy: withoutBusy(s.busy, id), actionError: (err as Error).message }));
      }
    },

    remove: async (id) => {
      if (get().busy[id]) return;
      set((s) => ({ busy: withBusy(s.busy, id, "delete"), actionError: null }));
      try {
        await api.remove(id);
        set((s) => ({ items: s.items.filter((i) => i.id !== id), busy: withoutBusy(s.busy, id) }));
      } catch (err) {
        set((s) => ({ busy: withoutBusy(s.busy, id), actionError: (err as Error).message }));
      }
    },

    clearActionError: () => set({ actionError: null }),
  };
});