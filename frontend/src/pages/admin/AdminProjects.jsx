import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api from "@/lib/api";

const STATUS_LABEL = {
  draft: "Draft",
  script_ready: "Script",
  scenes_ready: "Scenes",
  voice_ready: "Voice",
};

export default function AdminProjects() {
  const [projects, setProjects] = useState([]);
  useEffect(() => { api.get("/admin/projects").then(({ data }) => setProjects(data.projects)); }, []);
  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="admin-projects">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">Projects</div>
        <h1 className="font-display font-light text-4xl tracking-tight">{projects.length} {projects.length === 1 ? "project" : "projects"} across the platform.</h1>
      </motion.div>
      <div className="mt-10 glass rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.2em] text-white/40 border-b hairline">
              <th className="px-5 py-4">Product</th>
              <th className="px-5 py-4">Style</th>
              <th className="px-5 py-4">Platform</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Created</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id} className="border-b hairline last:border-0">
                <td className="px-5 py-4">{p.product_name}</td>
                <td className="px-5 py-4 text-[#F5A623] text-xs uppercase tracking-widest">{p.style}</td>
                <td className="px-5 py-4 text-white/70">{p.platform}</td>
                <td className="px-5 py-4 text-white/60">{STATUS_LABEL[p.status] || p.status}</td>
                <td className="px-5 py-4 text-white/50 text-xs">{(p.created_at || "").slice(0, 10)}</td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr><td colSpan="5" className="px-5 py-10 text-center text-white/40">No projects yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
