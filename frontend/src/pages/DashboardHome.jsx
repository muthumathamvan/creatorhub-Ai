import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, ArrowRight, Sparkles, Film, Mic2, ImageIcon } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";

const STATUS_LABEL = {
  draft: "Draft",
  script_ready: "Script ready",
  scenes_ready: "Scenes ready",
  voice_ready: "Voice ready",
};

export default function DashboardHome() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/projects").then(({ data }) => {
      setProjects(data);
      setLoading(false);
    });
  }, []);

  const stats = [
    { label: "Projects", value: projects.length, icon: Film },
    { label: "Scripts generated", value: projects.filter((p) => p.script).length, icon: Sparkles },
    { label: "Voiceovers", value: projects.filter((p) => p.voiceover_b64).length, icon: Mic2 },
    { label: "Credits", value: user?.credits ?? 0, icon: ImageIcon },
  ];

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-7xl mx-auto" data-testid="dashboard-home">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="eyebrow mb-3">Welcome back, {user?.name?.split(" ")[0] || "Creator"}</div>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight max-w-xl">
            Build something <span className="amber-text italic">cinematic</span> today.
          </h1>
          <Link to="/dashboard/new" className="btn-amber inline-flex items-center gap-2" data-testid="new-project-btn">
            <Plus size={16} /> New video project
          </Link>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
        {stats.map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">{s.label}</div>
              <s.icon size={16} className="text-[#F5A623]" />
            </div>
            <div className="font-display text-3xl">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display text-2xl">Your projects</h2>
          {projects.length > 0 && (
            <Link to="/dashboard/projects" className="text-sm text-white/60 hover:text-white inline-flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass rounded-2xl h-48 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {projects.slice(0, 6).map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass rounded-2xl p-12 text-center" data-testid="empty-state">
      <div className="h-14 w-14 mx-auto rounded-xl bg-[#F5A623]/10 border border-[#F5A623]/30 grid place-items-center mb-5">
        <Sparkles size={20} className="text-[#F5A623]" />
      </div>
      <div className="font-display text-2xl mb-2">No projects yet</div>
      <p className="text-sm text-white/60 max-w-md mx-auto">Start by briefing your first product. CreatorHub will write the script, storyboard scenes, generate visuals and voice it — in minutes.</p>
      <Link to="/dashboard/new" className="btn-amber mt-7 inline-flex items-center gap-2">
        <Plus size={16} /> Create your first project
      </Link>
    </div>
  );
}

export function ProjectCard({ project }) {
  return (
    <Link
      to={`/dashboard/projects/${project.id}`}
      className="group glass rounded-2xl p-6 hover:bg-white/[0.05] transition-all relative overflow-hidden"
      data-testid={`project-card-${project.id}`}
    >
      <div className="absolute inset-x-0 -top-20 h-40 bg-gradient-to-br from-[#F5A623]/20 to-transparent opacity-0 group-hover:opacity-100 blur-2xl transition-opacity" />
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#F5A623]">{project.style}</span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">{STATUS_LABEL[project.status] || project.status}</span>
        </div>
        <div className="font-display text-xl mb-2 line-clamp-1">{project.product_name}</div>
        <div className="text-sm text-white/60 line-clamp-2">{project.product_description}</div>
        <div className="mt-6 flex items-center justify-between text-xs text-white/40">
          <span>{project.platform}</span>
          <ArrowRight size={14} className="group-hover:text-[#F5A623] group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </Link>
  );
}
