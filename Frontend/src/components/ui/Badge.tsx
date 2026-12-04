import { cn } from "../../lib/utils";

const palette: Record<string, string> = {
  research: "bg-indigo-50 text-indigo-700 border-indigo-200",
  coding: "bg-violet-50 text-violet-700 border-violet-200",
  data: "bg-emerald-50 text-emerald-700 border-emerald-200",
  communication: "bg-amber-50 text-amber-700 border-amber-200",
  general: "bg-zinc-100 text-zinc-700 border-zinc-200",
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