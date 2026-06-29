import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import api from "@/lib/api";

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  useEffect(() => { api.get("/templates").then(({data}) => setTemplates(data.templates)); }, []);
  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-7xl mx-auto" data-testid="templates-page">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">Templates Marketplace</div>
        <h1 className="font-display font-light text-4xl tracking-tight">Start from a proven cinematic blueprint.</h1>
      </motion.div>
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {templates.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="group relative overflow-hidden rounded-2xl border hairline"
            data-testid={`template-${t.id}`}
          >
            <div className="aspect-[4/3] overflow-hidden">
              <img src={t.thumbnail} alt={t.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-1">{t.category}</div>
              <div className="font-display text-xl">{t.title}</div>
              <div className="text-xs text-white/70 mt-1">{t.description}</div>
              <Link to="/dashboard/new" className="mt-3 inline-block text-xs text-white/80 hover:text-[#F5A623]">Use template →</Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
