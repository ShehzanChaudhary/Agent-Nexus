import { Link } from "react-router-dom";
import { Hexagon } from "@phosphor-icons/react";

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#inside-the-app", label: "Inside the app" },
  { href: "#docs", label: "Docs" },
];

export function LandingNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-[#faf9f7]/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white">
            <Hexagon size={17} weight="fill" />
          </div>
          <span className="font-display text-[17px] font-semibold tracking-tight text-zinc-900">AgentHub</span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-[15px] text-zinc-600 transition-colors hover:text-zinc-900">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-5">
          <Link to="/auth/login" className="text-[15px] font-medium text-zinc-700 transition-colors hover:text-zinc-950">
            Sign in
          </Link>
          <Link
            to="/auth/signup"
            className="rounded-full bg-zinc-950 px-5 py-2.5 text-[15px] font-medium text-white transition-transform active:scale-[0.97]"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
