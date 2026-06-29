import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, Film, Sparkles, Mic2, FileVideo, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

const ICON = { users: Users, projects: Film, scripts_generated: Sparkles, voiceovers_generated: Mic2, exports_ready: FileVideo };
const LABELS = {
  users: "Total users",
  projects: "Projects",
  scripts_generated: "Scripts generated",
  voiceovers_generated: "Voiceovers",
  exports_ready: "Exports ready",
};

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/admin/stats").then(({ data }) => setStats(data)); }, []);

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="admin-overview">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3 flex items-center gap-2"><ShieldCheck size={12} /> Admin Console</div>
        <h1 className="font-display font-light text-4xl tracking-tight">Mission control.</h1>
        <p className="text-white/60 mt-3 max-w-xl">Operational health, growth, and credit consumption across the studio.</p>
      </motion.div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-10">
        {stats ? Object.entries(stats).map(([k, v]) => {
          const Icon = ICON[k] || Sparkles;
          return (
            <div key={k} className="glass rounded-2xl p-5" data-testid={`stat-${k}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">{LABELS[k] || k}</div>
                <Icon size={16} className="text-[#F5A623]" />
              </div>
              <div className="font-display text-3xl">{v}</div>
            </div>
          );
        }) : (
          [0,1,2,3,4].map(i => <div key={i} className="glass rounded-2xl h-28 animate-pulse" />)
        )}
      </div>

      <div className="glass rounded-2xl p-8 mt-10">
        <div className="font-display text-xl mb-2">Quick links</div>
        <p className="text-sm text-white/60 mb-5">Configure the platform.</p>
        <div className="flex flex-wrap gap-3">
          <a href="/admin/settings" className="btn-amber text-sm">Manage OpenAI keys</a>
          <a href="/admin/users" className="btn-ghost text-sm">Browse users</a>
          <a href="/admin/projects" className="btn-ghost text-sm">All projects</a>
        </div>
      </div>
    </div>
  );
}
