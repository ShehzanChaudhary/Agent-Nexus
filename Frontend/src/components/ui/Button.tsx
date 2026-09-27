import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "relative inline-flex items-center justify-center gap-2 rounded-xl font-medium",
          "transition-all duration-150 active:scale-[0.98] active:translate-y-[1px]",
          "disabled:opacity-50 disabled:pointer-events-none",
          size === "md" ? "h-11 px-5 text-sm" : "h-9 px-3.5 text-[13px]",
          variant === "primary" &&
            "bg-signal-500 text-white hover:bg-signal-400 shadow-[0_1px_0_rgba(255,255,255,0.15)_inset]",
          variant === "secondary" &&
            "bg-base-800 text-zinc-100 border border-base-700 hover:bg-base-700",
          variant === "ghost" && "text-zinc-400 hover:text-zinc-100 hover:bg-base-800",
          variant === "danger" && "bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/15",
          className
        )}
        {...props}
      >
        {loading ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>Working...</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);
Button.displayName = "Button";
