import { useEffect } from "react";
import { Link, NavLink, useLocation, useMatch, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChatCircleDots,
  Sparkle,
  Plugs,
  Robot,
  SignOut,
  Hexagon,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { useAuthStore } from "../../store/authStore";
import { useConversationStore } from "../../store/conversationStore";
import { initials, cn } from "../../lib/utils";

const NAV = [
  {
    to: "/app/chat",
    label: "Chat",
    icon: ChatCircleDots,
    end: true,
    // stays highlighted while a specific conversation is open
    match: (p: string) => p.startsWith("/app/chat"),
  },
  { to: "/app/skills", label: "Skills", icon: Sparkle },
  { to: "/app/tools", label: "Tool Registry", icon: Plugs },
  { to: "/app/agents", label: "Agents", icon: Robot },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const openId = useMatch("/app/chat/:conversationId")?.params.conversationId;

  const items = useConversationStore((s) => s.items);
  const status = useConversationStore((s) => s.status);
  const error = useConversationStore((s) => s.error);
  const load = useConversationStore((s) => s.load);
  const remove = useConversationStore((s) => s.remove);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this chat? This can't be undone.")) return;
    try {
      await remove(id);
      if (openId === id) navigate("/app/chat");
    } catch {
      // the store already holds the error message, shown above the list
    }
  }

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-base-800/80 bg-base-900/60 backdrop-blur-xl">
      <div className="flex items-center gap-2.5 px-6 py-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-signal-500 text-white shadow-diffuse-sm">
          <Hexagon size={18} weight="fill" />
        </div>
        <span className="font-display text-[15px] font-semibold tracking-tight text-zinc-50">AgentHub</span>
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {NAV.map(({ to, label, icon: Icon, end, match }) => (
          <NavLink key={to} to={to} end={end}>
            {({ isActive: routeActive }) => {
              const isActive = match ? match(pathname) : routeActive;
              return (
                <div className="group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors">
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-base-800 shadow-inner-edge"
                    />
                  )}
                  <Icon
                    size={18}
                    weight={isActive ? "fill" : "regular"}
                    className={`relative z-10 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? "text-signal-400" : "text-zinc-500"
                    }`}
                  />
                  <span className={`relative z-10 font-medium ${isActive ? "text-zinc-50" : "text-zinc-400"}`}>
                    {label}
                  </span>
                </div>
              );
            }}
          </NavLink>
        ))}
      </nav>

      <div className="mt-5 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-6 pb-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">Recent chats</span>
          <Link
            to="/app/chat"
            aria-label="New chat"
            title="New chat"
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-base-800 hover:text-zinc-100"
          >
            <Plus size={15} weight="bold" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-2">
          {error && (
            <div className="mb-2 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-400">
              {error}
              <button onClick={() => void load()} className="ml-2 underline hover:text-rose-300">
                Retry
              </button>
            </div>
          )}

          {status === "loading" && <p className="px-3 py-2 text-xs text-zinc-600">Loading chats…</p>}

          {status === "ready" && items.length === 0 && !error && (
            <p className="px-3 py-2 text-xs text-zinc-600">No chats yet. Send a message to start one.</p>
          )}

          <div className="flex flex-col gap-0.5">
            {items.map((c) => (
              <div key={c.id} className="group relative">
                <NavLink
                  to={`/app/chat/${c.id}`}
                  className={({ isActive }) =>
                    cn(
                      "block truncate rounded-lg py-2 pl-3 pr-9 text-[13px] transition-colors",
                      isActive
                        ? "bg-base-800 text-zinc-50"
                        : "text-zinc-400 hover:bg-base-800/60 hover:text-zinc-200"
                    )
                  }
                >
                  {c.title}
                </NavLink>
                <button
                  onClick={() => void handleDelete(c.id)}
                  aria-label="Delete chat"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-500 opacity-0 transition-opacity hover:text-rose-400 focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-base-800/80 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-base-800/60">
          <NavLink to="/app/account" className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-signal-500 to-signal-600 text-xs font-semibold text-white">
              {user ? initials(user.name) : "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100">{user?.name ?? "Guest"}</p>
              <p className="truncate text-xs text-zinc-500">{user?.email ?? "Not signed in"}</p>
            </div>
          </NavLink>
          <button
            onClick={logout}
            aria-label="Sign out"
            className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-base-800 hover:text-rose-400"
          >
            <SignOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}