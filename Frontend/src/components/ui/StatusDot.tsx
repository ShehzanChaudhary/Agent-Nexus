import { cn } from "../../lib/utils";

type Status = "connected" | "error" | "disconnected";

const styles: Record<Status, { dot: string; text: string; label: string }> = {
  connected: { dot: "bg-emerald-500", text: "text-emerald-600", label: "Connected" },
  error: { dot: "bg-rose-500", text: "text-rose-600", label: "Error" },
  disconnected: { dot: "bg-zinc-400", text: "text-zinc-9500", label: "Disconnected" },
};

export function StatusDot({ status }: { status: Status }) {
  const s = styles[status];
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-medium", s.text)}>
      <span className="relative flex h-2 w-2">
        {status === "connected" && (
          <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", s.dot)} />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", s.dot)} />
      </span>
      {s.label}
    </span>
  );
}

export type { Status };