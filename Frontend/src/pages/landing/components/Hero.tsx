import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const Hero3D = lazy(() => import("./Hero3D").then((m) => ({ default: m.Hero3D })));

export function Hero() {
  return (
    <section className="relative px-6 pb-20 pt-16 lg:px-10 lg:pt-24">
      <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-[56px] font-bold leading-[1.05] tracking-tight text-zinc-950 sm:text-[64px]"
          >
            All your AI agents. One place to run them.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-9500"
          >
            Connect agents from Azure, AWS, OpenAI or your own servers. Add skills and MCP tools.
            Then just chat, and the orchestrator sends each task to the right agent.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.5 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link
              to="/auth/signup"
              className="rounded-full bg-zinc-950 px-7 py-3.5 text-[15px] font-medium text-white transition-transform active:scale-[0.97]"
            >
              Get started
            </Link>
            <a
              href="#how-it-works"
              className="rounded-full border border-zinc-300 bg-white px-7 py-3.5 text-[15px] font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
            >
              See how it works
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mt-14 text-sm text-zinc-600"
          >
            Works with <span className="font-medium text-zinc-600">Azure AI Foundry</span>,{" "}
            <span className="font-medium text-zinc-600">AWS Bedrock</span>,{" "}
            <span className="font-medium text-zinc-600">OpenAI</span> and self-hosted agents
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full"
        >
          <Suspense
            fallback={<div className="aspect-square w-full max-w-[560px] animate-pulse rounded-full bg-zinc-100" />}
          >
            <Hero3D />
          </Suspense>
          <p className="mt-2 text-center text-xs text-zinc-600">Drag to rotate</p>
        </motion.div>
      </div>
    </section>
  );
}
