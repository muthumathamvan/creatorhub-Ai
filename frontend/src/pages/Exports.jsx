import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Download, Film, FileVideo, Loader2, RefreshCw } from "lucide-react";
import api from "@/lib/api";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Exports() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get("/projects").then(({ data }) => {
      setProjects(data);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const ready = projects.filter((p) => p.export_status === "ready" && p.export_url);
  const rendering = projects.filter((p) => p.export_status === "rendering");

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="exports-page">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3 flex items-center gap-2"><FileVideo size={12} /> Video Exports</div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight">Your finished cuts.</h1>
          <button onClick={load} className="btn-ghost text-sm inline-flex items-center gap-2" data-testid="refresh-exports-btn">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        <p className="text-white/60 mt-3 max-w-xl">
          Final MP4 renders are stored here. Download in 1280×720 — or jump back into a project to re-export.
        </p>
      </motion.div>

      {loading ? (
        <div className="mt-10 grid md:grid-cols-2 gap-5">{[0, 1, 2].map((i) => <div key={i} className="glass h-60 rounded-2xl animate-pulse" />)}</div>
      ) : (
        <>
          {rendering.length > 0 && (
            <div className="mt-10">
              <div className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-3">Currently rendering</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rendering.map((p) => (
                  <div key={p.id} className="glass rounded-2xl p-6 flex items-center gap-4" data-testid={`rendering-${p.id}`}>
                    <Loader2 className="animate-spin text-[#F5A623]" size={20} />
                    <div className="flex-1">
                      <div className="font-display text-lg">{p.product_name}</div>
                      <div className="text-xs text-white/50">FFmpeg is stitching scenes…</div>
                    </div>
                    <Link to={`/dashboard/projects/${p.id}`} className="text-xs text-[#F5A623] hover:underline">Open</Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10">
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-3">Ready to download · {ready.length}</div>
            {ready.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center" data-testid="exports-empty">
                <Film size={28} className="text-[#F5A623] mx-auto mb-4" />
                <div className="font-display text-2xl mb-2">No exports yet</div>
                <p className="text-sm text-white/60 max-w-md mx-auto mb-6">
                  Open any project, render the scene visuals, then hit Export to produce a final MP4. It&apos;ll land here.
                </p>
                <Link to="/dashboard" className="btn-amber inline-block text-sm">Back to Studio</Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {ready.map((p) => {
                  const url = `${BACKEND_URL}${p.export_url}`;
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass rounded-2xl overflow-hidden"
                      data-testid={`export-card-${p.id}`}
                    >
                      <div className="aspect-video bg-[#0a0a0a]">
                        <video
                          src={url}
                          controls
                          preload="metadata"
                          className="w-full h-full object-cover"
                          data-testid={`export-player-${p.id}`}
                        />
                      </div>
                      <div className="p-5">
                        <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-1">{p.style} · {p.platform}</div>
                        <div className="font-display text-lg line-clamp-1">{p.product_name}</div>
                        <div className="flex items-center justify-between mt-4">
                          <div className="text-[11px] text-white/40">{(p.created_at || "").slice(0, 10)}</div>
                          <div className="flex gap-2">
                            <Link to={`/dashboard/projects/${p.id}`} className="text-xs text-white/60 hover:text-white">Open project →</Link>
                            <a
                              href={url}
                              download={`${p.product_name.replace(/\s+/g, "-")}.mp4`}
                              className="btn-amber text-xs inline-flex items-center gap-1.5 !py-2 !px-3"
                              data-testid={`download-export-${p.id}`}
                            >
                              <Download size={12} /> Download
                            </a>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
