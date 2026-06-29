import { motion } from "framer-motion";

export default function Stub({ title, eyebrow, body }) {
  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-5xl mx-auto" data-testid={`stub-${title.toLowerCase().replace(/\s+/g, "-")}`}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">{eyebrow}</div>
        <h1 className="font-display font-light text-4xl tracking-tight">{title}</h1>
        <p className="text-white/60 mt-3 max-w-xl">{body}</p>
        <div className="mt-10 glass rounded-2xl p-10">
          <div className="font-display text-xl mb-2">Coming next</div>
          <p className="text-sm text-white/60">This module is part of our roadmap. In v1 we&apos;ve prioritized end-to-end Script → Scenes → Voice. Drop us a note and we&apos;ll prioritize this for you.</p>
        </div>
      </motion.div>
    </div>
  );
}
