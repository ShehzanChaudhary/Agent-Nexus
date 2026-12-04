import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export function CTASection() {
  return (
    <section className="px-6 py-28 text-center lg:px-10">
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45 }}
        className="font-display text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl"
      >
        Bring your agents together today.
      </motion.h2>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.08, duration: 0.45 }}
      >
        <Link
          to="/auth/signup"
          className="mt-9 inline-block rounded-full bg-zinc-950 px-8 py-3.5 text-[15px] font-medium text-white transition-transform active:scale-[0.97]"
        >
          Get started
        </Link>
      </motion.div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer id="docs" className="border-t border-zinc-200 px-6 py-7 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-sm text-zinc-9500 sm:flex-row">
        <span>© {new Date().getFullYear()} AgentHub</span>
        <div className="flex items-center gap-6">
          <a href="#docs" className="transition-colors hover:text-zinc-800">Docs</a>
          <a href="https://github.com" className="transition-colors hover:text-zinc-800">GitHub</a>
          <a href="#privacy" className="transition-colors hover:text-zinc-800">Privacy</a>
        </div>
      </div>
    </footer>
  );
}
