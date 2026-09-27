import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { ChatCircleDots, Sparkle, Plugs, Robot, SignOut, Hexagon } from "@phosphor-icons/react";
import { useAuthStore } from "../../store/authStore";
import { initials } from "../../lib/utils";

const NAV = [
  { to: "/", label: "Chat", icon: ChatCircleDots, end: true },
  { to: "/skills", label: "Skills", icon: Sparkle },
  { to: "/tools", label: "Tool Registry", icon: Plugs },
  { to: "/agents", label: "Agents", icon: Robot },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-base-800/80 bg-base-900/60 backdrop-blur-xl">
      <div className="flex items-center gap-2.5 px-6 py-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-signal-500 text-white shadow-diffuse-sm">
          <Hexagon size={18} weight="fill" />
        </div>
        <span className="font-display text-[15px] font-semibold tracking-tight text-zinc-50">AgentHub</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            {({ isActive }) => (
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
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-base-800/80 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-base-800/60">
          <NavLink to="/auth/me" className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-signal-500 to-signal-600 text-xs font-semibold text-white">
              {user ? initials(user.name) : "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100">{user?.name ?? "Guest"}</p>
              <p className="truncate text-xs text-zinc-500">{user?.role ?? "Not signed in"}</p>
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
