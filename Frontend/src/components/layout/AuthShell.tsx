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
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-base-950 px-4">
      {/* 3D perspective grid backdrop */}
      <div className="perspective-container pointer-events-none absolute inset-0 flex items-end justify-center overflow-hidden">
        <motion.div
          initial={{ rotateX: 62, y: 120, opacity: 0 }}
          animate={{ rotateX: 62, y: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="preserve-3d h-[70vh] w-[160vw] shrink-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(93,140,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(93,140,255,0.14) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "linear-gradient(to top, black, transparent 75%)",
          }}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[50vh] bg-gradient-to-b from-signal-500/[0.08] to-transparent" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="mb-8 flex h-11 w-11 items-center justify-center rounded-2xl bg-signal-500 text-white shadow-diffuse-sm"
        >
          <Hexagon size={22} weight="fill" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.4 }}
          className="mb-8 w-full text-center"
        >
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-signal-400/80">{eyebrow}</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-50">{title}</h1>
          <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 180, damping: 22 }}
          className="glass-panel w-full rounded-3xl p-7"
        >
          {children}
        </motion.div>

        <div className="mt-6 text-sm text-zinc-500">{footer}</div>
      </div>
    </div>
  );
}
