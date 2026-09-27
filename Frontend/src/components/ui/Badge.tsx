import { cn } from "../../lib/utils";

const palette: Record<string, string> = {
  research: "bg-signal-500/10 text-signal-400 border-signal-500/20",
  coding: "bg-violet-500/10 text-violet-300 border-violet-500/20",
  data: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  communication: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  general: "bg-zinc-500/10 text-zinc-300 border-zinc-500/20",
};

export function Badge({ tone = "general", children }: { tone?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
        palette[tone] ?? palette.general
      )}
    >
      {children}
    </span>
  );
}
