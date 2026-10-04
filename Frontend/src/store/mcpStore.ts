import { create } from "zustand";
import { mcpServers as api, type McpServer, type McpServerInput } from "../lib/api";

type BusyAction = "connect" | "disconnect" | "delete";

interface McpState {
  items: McpServer[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null; // the list could not be loaded
  actionError: string | null; // a connect, disconnect or delete failed
  busy: Record<string, BusyAction>; // servers with a request in flight
  load: () => Promise<void>;
  create: (input: McpServerInput) => Promise<void>;
  connect: (id: string) => Promise<void>;
  disconnect: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearActionError: () => void;
}

const replaceItem = (items: McpServer[], updated: McpServer) =>
  items.map((i) => (i.id === updated.id ? updated : i));

const withBusy = (busy: Record<string, BusyAction>, id: string, action: BusyAction) => ({ ...busy, [id]: action });

const withoutBusy = (busy: Record<string, BusyAction>, id: string) => {
  const next = { ...busy };
  delete next[id];
  return next;
};

export const useMcpStore = create<McpState>((set, get) => {
  // connect and disconnect share the same flow, only the API call differs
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
        const fetched = await api.list();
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
      const created = await api.create(input);
      set((s) => ({ items: [created, ...s.items] }));
    },

    connect: (id) => switchConnection(id, "connect"),
    disconnect: (id) => switchConnection(id, "disconnect"),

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