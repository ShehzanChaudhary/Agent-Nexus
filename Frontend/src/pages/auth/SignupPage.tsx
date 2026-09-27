import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Envelope, LockKey, Eye, EyeSlash, WarningCircle, Check } from "@phosphor-icons/react";
import { AuthShell } from "../../components/layout/AuthShell";
import { Field, inputClasses } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { useAuthStore } from "../../store/authStore";
import { cn } from "../../lib/utils";

const RULES = [
  { test: (p: string) => p.length >= 8, label: "At least 8 characters" },
  { test: (p: string) => /[0-9]/.test(p), label: "One number" },
];

export function SignupPage() {
  const navigate = useNavigate();
  const signup = useAuthStore((s) => s.signup);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const rulesPassed = RULES.every((r) => r.test(password));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Tell us your name.");
    if (!email) return setError("Enter a work email.");
    if (!rulesPassed) return setError("Your password doesn't meet the requirements below.");

    setLoading(true);
    try {
      await signup(name.trim(), email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="AgentHub"
      title="Create your workspace"
      subtitle="Connect agents, tools, and skills in one place."
      footer={
        <span>
          Already have an account?{" "}
          <Link to="/auth/login" className="font-medium text-signal-400 hover:text-signal-300">
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <Field label="Full name">
          <div className="relative">
            <User size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Priya Shenoy"
              className={`${inputClasses} pl-10`}
            />
          </div>
        </Field>

        <Field label="Email">
          <div className="relative">
            <Envelope size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className={`${inputClasses} pl-10`}
            />
          </div>
        </Field>

        <Field label="Password">
          <div className="relative">
            <LockKey size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`${inputClasses} pl-10 pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-300"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <ul className="mt-1 flex flex-col gap-1">
            {RULES.map((r) => {
              const passed = r.test(password);
              return (
                <li
                  key={r.label}
                  className={cn(
                    "flex items-center gap-1.5 text-xs transition-colors",
                    passed ? "text-emerald-400" : "text-zinc-600"
                  )}
                >
                  <Check size={13} weight="bold" className={passed ? "opacity-100" : "opacity-30"} />
                  {r.label}
                </li>
              );
            })}
          </ul>
        </Field>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-sm text-rose-400">
            <WarningCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button type="submit" loading={loading} className="mt-1 w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
