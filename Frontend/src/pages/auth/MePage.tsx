import { motion } from "framer-motion";
import { Envelope, IdentificationCard, CalendarBlank, ShieldCheck } from "@phosphor-icons/react";
import { useAuthStore } from "../../store/authStore";
import { TiltCard } from "../../components/ui/TiltCard";
import { initials } from "../../lib/utils";
import { Button } from "../../components/ui/Button";

export function MePage() {
  const { user, logout } = useAuthStore();

  if (!user) return null;

  const rows = [
    { icon: IdentificationCard, label: "User ID", value: user.id.slice(0, 18) },
    { icon: Envelope, label: "Email", value: user.email },
    { icon: ShieldCheck, label: "Role", value: user.role },
    {
      icon: CalendarBlank,
      label: "Member since",
      value: new Date(user.createdAt).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">Account</h1>
        <p className="mt-1 text-sm text-zinc-500">Your session details for this AgentHub workspace.</p>
      </div>

      <TiltCard className="max-w-xl">
        <div className="p-8">
          <div className="mb-8 flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-signal-500 to-signal-600 text-lg font-semibold text-white shadow-diffuse-sm"
            >
              {initials(user.name)}
            </motion.div>
            <div>
              <p className="font-display text-lg font-semibold text-zinc-50">{user.name}</p>
              <p className="text-sm text-zinc-500">{user.email}</p>
            </div>
          </div>

          <div className="divide-y divide-base-800">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between py-3.5">
                <span className="flex items-center gap-2.5 text-sm text-zinc-500">
                  <row.icon size={16} />
                  {row.label}
                </span>
                <span className="font-mono text-sm text-zinc-200">{row.value}</span>
              </div>
            ))}
          </div>

          <Button variant="secondary" onClick={logout} className="mt-7 w-full">
            Sign out
          </Button>
        </div>
      </TiltCard>
    </div>
  );
}
