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
          "relative inline-flex items-center justify-center gap-2 rounded-full font-medium",
          "transition-all duration-150 active:scale-[0.97]",
          "disabled:opacity-50 disabled:pointer-events-none",
          size === "md" ? "h-11 px-6 text-[15px]" : "h-9 px-4 text-[13px]",
          variant === "primary" && "bg-zinc-950 text-white hover:bg-zinc-800",
          variant === "secondary" &&
            "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50",
          variant === "ghost" && "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950",
          variant === "danger" &&
            "border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100",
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