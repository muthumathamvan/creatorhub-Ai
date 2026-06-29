import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { ProjectCard } from "./DashboardHome";

export default function ProjectsList() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/projects").then(({ data }) => { setProjects(data); setLoading(false); });
  }, []);

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-7xl mx-auto" data-testid="projects-list">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">All Projects</div>
        <h1 className="font-display font-light text-4xl tracking-tight">Your studio archive.</h1>
      </motion.div>
      {loading ? (
        <div className="mt-10 grid md:grid-cols-3 gap-5">{[0,1,2,3,4,5].map(i => <div key={i} className="glass h-48 rounded-2xl animate-pulse" />)}</div>
      ) : projects.length === 0 ? (
        <div className="mt-10 glass rounded-2xl p-10 text-center">
          <div className="font-display text-2xl mb-3">Nothing here yet</div>
          <Link to="/dashboard/new" className="btn-amber inline-block mt-3">Create your first video</Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
        </div>
      )}
    </div>
  );
}
