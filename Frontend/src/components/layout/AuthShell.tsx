import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { Hexagon } from "@phosphor-icons/react";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#faf9f7] px-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[45vh] bg-gradient-to-b from-indigo-500/[0.06] to-transparent" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="mb-8 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 text-white"
        >
          <Hexagon size={22} weight="fill" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.4 }}
          className="mb-8 w-full text-center"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-500">{eyebrow}</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950">{title}</h1>
          <p className="mt-2 text-sm text-zinc-9500">{subtitle}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 180, damping: 22 }}
          className="w-full rounded-3xl border border-zinc-200 bg-white p-7 shadow-[0_1px_2px_rgba(24,24,27,0.04),0_24px_48px_-24px_rgba(24,24,27,0.12)]"
        >
          {children}
        </motion.div>

        <div className="mt-6 text-sm text-zinc-9500">{footer}</div>
      </div>
    </div>
  );
}