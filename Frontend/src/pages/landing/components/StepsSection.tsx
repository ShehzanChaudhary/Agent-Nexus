import { motion } from "framer-motion";

const STEPS = [
  {
    n: 1,
    title: "Connect your agents",
    body: "Paste an endpoint for any agent, hosted on any cloud or on your own infrastructure.",
  },
  {
    n: 2,
    title: "Add skills and tools",
    body: "Turn on reusable skills and register MCP servers like GitHub, Postgres and Slack.",
  },
  {
    n: 3,
    title: "Chat with the orchestrator",
    body: "Ask in plain language. It picks the agent, calls the tools and brings back one answer.",
  },
];

const SERVERS = [
  { name: "GitHub", status: "Connected" },
  { name: "Postgres", status: "Connected" },
  { name: "Slack", status: "Error" },
];

export function StepsSection() {
  return (
    <section id="how-it-works" className="px-6 py-20 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.4 }}
          className="font-display text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl"
        >
          Set up in three steps
        </motion.h2>
        <p className="mt-4 max-w-xl text-lg text-zinc-9500">
          No glue code between your agents. Connect them once and talk to all of them from one chat.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.08, duration: 0.45 }}
              className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.12)]"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-sm font-medium text-zinc-9500">
                {s.n}
              </div>
              <h3 className="mt-6 font-display text-xl font-semibold text-zinc-950">{s.title}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-zinc-9500">{s.body}</p>
            </motion.div>
          ))}
        </div>

        <div id="inside-the-app" className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45 }}
            className="rounded-3xl border border-zinc-200 bg-white p-7"
          >
            <h3 className="font-display text-xl font-semibold text-zinc-950">One chat for every agent</h3>
            <p className="mt-2.5 text-[15px] text-zinc-9500">Ask once, the orchestrator does the routing.</p>
            <div className="mt-6 rounded-2xl bg-zinc-50 px-5 py-4 text-[15px] text-zinc-700">
              Summarize open tickets from the last 24 hours
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: 0.08, duration: 0.45 }}
            className="rounded-3xl border border-zinc-200 bg-white p-7"
          >
            <h3 className="font-display text-xl font-semibold text-zinc-950">See what is connected</h3>
            <p className="mt-2.5 text-[15px] text-zinc-9500">Status of every server at a glance.</p>
            <div className="mt-6 divide-y divide-zinc-100">
              {SERVERS.map((s) => (
                <div key={s.name} className="flex items-center justify-between py-3 text-[15px]">
                  <span className="text-zinc-700">{s.name}</span>
                  <span className={s.status === "Connected" ? "font-medium text-emerald-600" : "font-medium text-rose-500"}>
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
