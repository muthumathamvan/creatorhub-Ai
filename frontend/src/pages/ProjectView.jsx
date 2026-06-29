import { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Sparkles, Film, Mic2, ImageIcon, Loader2, Play, Pause, Volume2,
  Wand2, Check, Clock, Download, Video, Clapperboard, AlertCircle, RefreshCw,
} from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

const TABS = [
  { key: "script", label: "Script", icon: Sparkles },
  { key: "scenes", label: "Scenes", icon: Film },
  { key: "voice", label: "Voiceover", icon: Mic2 },
  { key: "video", label: "Video Clips", icon: Video },
  { key: "export", label: "Export", icon: Clapperboard },
];

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const mediaUrl = (path) => path ? `${BACKEND_URL}${path}` : null;

export default function ProjectView() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [voices, setVoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("script");
  const [busy, setBusy] = useState({ script: false, scenes: false, voice: false, image: null, video: null, export: false });

  useEffect(() => {
    Promise.all([api.get(`/projects/${id}`), api.get(`/voices`)]).then(([p, v]) => {
      setProject(p.data);
      setVoices(v.data.voices);
      setLoading(false);
    }).catch(() => { toast.error("Project not found"); setLoading(false); });
  }, [id]);

  // Poll for in-progress video jobs every 12s
  const pollVideos = useCallback(async () => {
    if (!project?.scene_videos) return;
    const pending = Object.entries(project.scene_videos).filter(
      ([, v]) => ["queued", "in_progress"].includes(v.status)
    );
    for (const [idx] of pending) {
      try {
        const { data } = await api.get(`/projects/${id}/scene-video/${idx}/status`);
        setProject(data);
    } catch (e) {
      /* keep polling */
      void e;
    }
    }
  }, [id, project?.scene_videos]);

  const hasPending = useMemo(
    () => !!project?.scene_videos && Object.values(project.scene_videos).some(v => ["queued", "in_progress"].includes(v.status)),
    [project?.scene_videos]
  );

  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(pollVideos, 12000);
    return () => clearInterval(t);
  }, [hasPending, pollVideos]);

  // Poll for export
  useEffect(() => {
    if (project?.export_status !== "rendering") return;
    const t = setInterval(async () => {
      try {
        const { data } = await api.get(`/projects/${id}`);
        setProject(data);
      } catch (err) {
        void err;
      }
    }, 5000);
    return () => clearInterval(t);
  }, [project?.export_status, id]);

  const generateScript = async () => {
    setBusy(b => ({ ...b, script: true }));
    try { const { data } = await api.post(`/projects/${id}/script`); setProject(data); toast.success("Script generated"); }
    catch (e) { toast.error(e?.response?.data?.detail || "Script failed"); }
    setBusy(b => ({ ...b, script: false }));
  };
  const generateScenes = async () => {
    setBusy(b => ({ ...b, scenes: true }));
    try { const { data } = await api.post(`/projects/${id}/scenes`); setProject(data); setTab("scenes"); toast.success("Scenes storyboarded"); }
    catch (e) { toast.error(e?.response?.data?.detail || "Scenes failed"); }
    setBusy(b => ({ ...b, scenes: false }));
  };
  const generateVoice = async (voice_id) => {
    if (!project?.scenes?.length) return toast.error("Generate scenes first");
    const text = project.scenes.map(s => s.voiceover).join(" ");
    setBusy(b => ({ ...b, voice: true }));
    try { const { data } = await api.post(`/projects/${id}/voiceover`, { project_id: id, voice_id, text }); setProject(data); toast.success("Voiceover ready"); }
    catch (e) { toast.error(e?.response?.data?.detail || "Voiceover failed"); }
    setBusy(b => ({ ...b, voice: false }));
  };
  const generateImage = async (idx, prompt) => {
    setBusy(b => ({ ...b, image: idx }));
    try { const { data } = await api.post(`/projects/${id}/scene-image`, { project_id: id, scene_index: idx, prompt }); setProject(data); toast.success(`Scene ${idx + 1} visual rendered`); }
    catch (e) { toast.error(e?.response?.data?.detail || "Image failed"); }
    setBusy(b => ({ ...b, image: null }));
  };
  const generateVideo = async (idx, prompt, seconds = "4") => {
    setBusy(b => ({ ...b, video: idx }));
    try {
      const { data } = await api.post(`/projects/${id}/scene-video`, { scene_index: idx, prompt, model: "sora-2", size: "1280x720", seconds });
      setProject(data);
      toast.success(`Sora 2 video queued (~2–5 min). We'll poll automatically.`);
    } catch (e) { toast.error(e?.response?.data?.detail || "Video gen failed"); }
    setBusy(b => ({ ...b, video: null }));
  };
  const exportProject = async () => {
    setBusy(b => ({ ...b, export: true }));
    try { const { data } = await api.post(`/projects/${id}/export`); setProject(data); toast.success("Export started"); setTab("export"); }
    catch (e) { toast.error(e?.response?.data?.detail || "Export failed"); }
    setBusy(b => ({ ...b, export: false }));
  };

  if (loading) return <div className="p-12"><Loader2 className="animate-spin text-[#F5A623]" /></div>;
  if (!project) return <div className="p-12">Project not found. <Link className="amber-text" to="/dashboard">Back</Link></div>;

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="project-view">
      <Link to="/dashboard" className="text-sm text-white/60 hover:text-white inline-flex items-center gap-2 mb-8">
        <ArrowLeft size={14} /> Back to Studio
      </Link>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">{project.style} · {project.platform}</div>
        <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight">{project.product_name}</h1>
        <p className="text-white/60 mt-3 max-w-2xl">{project.product_description}</p>
      </motion.div>

      <div className="mt-10 grid grid-cols-2 md:grid-cols-5 gap-3">
        <ProgressStep done={!!project.script} label="Script" />
        <ProgressStep done={project.scenes.length > 0} label="Scenes" />
        <ProgressStep done={!!project.voiceover_b64} label="Voice" />
        <ProgressStep done={Object.keys(project.scene_videos || {}).length > 0} label="Clips" />
        <ProgressStep done={project.export_status === "ready"} label="Export" />
      </div>

      <div className="mt-10 border-b hairline flex gap-6 overflow-x-auto no-scrollbar">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`pb-3 inline-flex items-center gap-2 text-sm whitespace-nowrap border-b-2 transition-colors ${
              tab === t.key ? "border-[#F5A623] text-white" : "border-transparent text-white/50 hover:text-white"
            }`} data-testid={`tab-${t.key}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-8">
          {tab === "script" && <ScriptTab project={project} busy={busy.script} onGenerate={generateScript} onNext={generateScenes} busyScenes={busy.scenes} />}
          {tab === "scenes" && <ScenesTab project={project} busy={busy.scenes} busyImage={busy.image} onGenerate={generateScenes} onImage={generateImage} />}
          {tab === "voice" && <VoiceTab project={project} voices={voices} busy={busy.voice} onGenerate={generateVoice} />}
          {tab === "video" && <VideoTab project={project} busyIdx={busy.video} onGenerate={generateVideo} />}
          {tab === "export" && <ExportTab project={project} busy={busy.export} onExport={exportProject} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ProgressStep({ done, label }) {
  return (
    <div className={`glass rounded-xl px-4 py-3 flex items-center justify-between ${done ? "border-[#F5A623]/40" : ""}`}>
      <span className="text-sm text-white/70">{label}</span>
      {done ? <Check size={16} className="text-[#F5A623]" /> : <Clock size={14} className="text-white/30" />}
    </div>
  );
}

function ScriptTab({ project, busy, onGenerate, onNext, busyScenes }) {
  const s = project.script;
  if (!s) {
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <div className="h-14 w-14 mx-auto rounded-xl bg-[#F5A623]/10 border border-[#F5A623]/30 grid place-items-center mb-5">
          <Wand2 size={20} className="text-[#F5A623]" />
        </div>
        <div className="font-display text-2xl mb-2">Let GPT-5.2 write your script</div>
        <p className="text-sm text-white/60 max-w-md mx-auto mb-6">Hook → Story → Problem → Solution → Emotional Trigger → CTA.</p>
        <button onClick={onGenerate} disabled={busy} className="btn-amber inline-flex items-center gap-2 disabled:opacity-60" data-testid="generate-script-btn">
          {busy ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />} Generate script
        </button>
      </div>
    );
  }
  const parts = [["Hook", s.hook], ["Story", s.story], ["Problem", s.problem], ["Solution", s.solution], ["Emotional Trigger", s.emotional_trigger], ["CTA", s.cta]];
  return (
    <div className="space-y-4" data-testid="script-output">
      {parts.map(([label, val], i) => (
        <motion.div key={label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-2xl p-6">
          <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-2">{label}</div>
          <div className="font-display text-lg leading-snug">{val}</div>
        </motion.div>
      ))}
      <div className="flex gap-3 pt-4">
        <button onClick={onGenerate} disabled={busy} className="btn-ghost inline-flex items-center gap-2 text-sm">
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />} Regenerate
        </button>
        <button onClick={onNext} disabled={busyScenes} className="btn-amber inline-flex items-center gap-2 text-sm" data-testid="next-storyboard-btn">
          {busyScenes ? <Loader2 className="animate-spin" size={14} /> : <Film size={14} />} Storyboard scenes
        </button>
      </div>
    </div>
  );
}

function ScenesTab({ project, busy, busyImage, onGenerate, onImage }) {
  if (!project.script) return <div className="text-white/60 text-sm">Generate the script first.</div>;
  if (project.scenes.length === 0) {
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <div className="font-display text-2xl mb-3">Storyboard your scenes</div>
        <p className="text-sm text-white/60 max-w-md mx-auto mb-6">Six cinematic scenes with camera moves, music and voiceover lines.</p>
        <button onClick={onGenerate} disabled={busy} className="btn-amber inline-flex items-center gap-2">
          {busy ? <Loader2 className="animate-spin" size={16} /> : <Film size={16} />} Generate scenes
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-5" data-testid="scenes-output">
      {project.scenes.map((sc, i) => {
        const b64 = project.scene_images?.[String(i)];
        return (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass rounded-2xl overflow-hidden grid md:grid-cols-5 gap-0" data-testid={`scene-card-${i}`}>
            <div className="md:col-span-2 relative bg-[#0a0a0a] aspect-video md:aspect-auto md:min-h-[220px]">
              {b64 ? (
                <img src={`data:image/png;base64,${b64}`} className="absolute inset-0 w-full h-full object-cover" alt={`Scene ${i + 1}`} />
              ) : (
                <div className="absolute inset-0 grid place-items-center">
                  <button onClick={() => onImage(i, sc.visual_prompt)} disabled={busyImage === i}
                    className="btn-ghost text-xs inline-flex items-center gap-2" data-testid={`gen-scene-image-${i}`}>
                    {busyImage === i ? <Loader2 className="animate-spin" size={14} /> : <ImageIcon size={14} />}
                    {busyImage === i ? "Rendering…" : "Render visual"}
                  </button>
                </div>
              )}
              <div className="absolute top-3 left-3 text-[10px] font-mono px-2 py-1 rounded-full bg-black/60 backdrop-blur">
                SCENE {String(i + 1).padStart(2, "0")}
              </div>
            </div>
            <div className="md:col-span-3 p-6">
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-2">{sc.title}</div>
              <div className="font-display text-lg leading-snug mb-4">&ldquo;{sc.voiceover}&rdquo;</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <Kv label="Visual">{sc.visual_prompt}</Kv>
                <Kv label="Camera">{sc.camera_movement}</Kv>
                <Kv label="Music" className="sm:col-span-2">{sc.background_music}</Kv>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function Kv({ label, children, className = "" }) {
  return (
    <div className={`bg-white/[0.03] border hairline rounded-lg p-3 ${className}`}>
      <div className="text-[9px] uppercase tracking-[0.25em] text-white/40 mb-1">{label}</div>
      <div className="text-white/80 leading-snug">{children}</div>
    </div>
  );
}

function VoiceTab({ project, voices, busy, onGenerate }) {
  const [selected, setSelected] = useState(project.voice_id || voices[0]?.voice_id);
  if (!project.scenes.length) return <div className="text-white/60 text-sm">Generate scenes first.</div>;
  return (
    <div className="space-y-6" data-testid="voice-tab">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {voices.map((v) => (
          <button key={v.voice_id} onClick={() => setSelected(v.voice_id)}
            className={`text-left glass rounded-xl p-5 border transition-all ${
              selected === v.voice_id ? "border-[#F5A623]/50 bg-[#F5A623]/[0.04]" : "hover:bg-white/[0.05]"
            }`} data-testid={`voice-option-${v.name}`}>
            <div className="flex items-center justify-between mb-1">
              <div className="font-display text-lg">{v.name}</div>
              <Volume2 size={14} className="text-white/40" />
            </div>
            <div className="text-xs text-white/50">{v.gender} · {v.accent}</div>
            <div className="text-xs text-white/60 mt-2">{v.vibe}</div>
          </button>
        ))}
      </div>
      <div className="glass rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="text-sm text-white/80 max-w-2xl">{project.scenes.map(s => s.voiceover).join(" ")}</div>
        <button onClick={() => onGenerate(selected)} disabled={busy || !selected} className="btn-amber inline-flex items-center gap-2" data-testid="generate-voice-btn">
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Mic2 size={14} />} Generate voiceover
        </button>
      </div>
      {project.voiceover_b64 && (
        <div className="glass rounded-2xl p-6">
          <div className="text-xs uppercase tracking-[0.25em] text-white/40 mb-3">Voiceover ready</div>
          <audio controls src={`data:audio/mpeg;base64,${project.voiceover_b64}`} className="w-full" data-testid="voice-audio" />
        </div>
      )}
    </div>
  );
}

function VideoTab({ project, busyIdx, onGenerate }) {
  if (!project.scenes.length) return <div className="text-white/60 text-sm">Generate scenes first.</div>;
  const SECS = ["4", "8", "12"];
  return (
    <div className="space-y-5" data-testid="video-tab">
      <div className="glass rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <Video size={18} className="text-[#F5A623] mt-1" />
          <div className="flex-1">
            <div className="font-display text-lg">Sora 2 — OpenAI native video</div>
            <p className="text-sm text-white/60 mt-1">
              Generate a cinematic 4–12s video clip per scene. Uses the OpenAI key configured in <Link to="/admin/settings" className="text-[#F5A623] hover:underline">Admin Settings</Link>. Each clip takes ~2–5 minutes — we&apos;ll poll automatically.
            </p>
          </div>
        </div>
      </div>

      {project.scenes.map((sc, i) => {
        const v = project.scene_videos?.[String(i)] || {};
        const url = v.url ? mediaUrl(v.url) : null;
        const isWorking = ["queued", "in_progress"].includes(v.status);
        return (
          <div key={i} className="glass rounded-2xl p-6 grid md:grid-cols-5 gap-5" data-testid={`video-scene-${i}`}>
            <div className="md:col-span-2 relative aspect-video bg-[#0a0a0a] rounded-xl overflow-hidden">
              {url ? (
                <video src={url} controls className="absolute inset-0 w-full h-full object-cover" />
              ) : v.status === "failed" ? (
                <div className="absolute inset-0 grid place-items-center text-center p-4">
                  <div>
                    <AlertCircle size={20} className="text-red-400 mx-auto mb-2" />
                    <div className="text-xs text-red-400">Generation failed</div>
                    <div className="text-[10px] text-white/40 mt-1 break-words max-w-[200px]">{v.error?.slice(0, 100)}</div>
                  </div>
                </div>
              ) : isWorking ? (
                <div className="absolute inset-0 grid place-items-center text-center">
                  <div>
                    <Loader2 size={20} className="text-[#F5A623] mx-auto animate-spin mb-2" />
                    <div className="text-xs text-white/60 uppercase tracking-[0.2em]">{v.status}</div>
                    {v.progress != null && <div className="text-[10px] text-white/40 mt-1">{v.progress}%</div>}
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="text-white/40 text-xs">No clip yet</div>
                </div>
              )}
              <div className="absolute top-3 left-3 text-[10px] font-mono px-2 py-1 rounded-full bg-black/60 backdrop-blur">
                SCENE {String(i + 1).padStart(2, "0")}
              </div>
            </div>
            <div className="md:col-span-3 flex flex-col">
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-1">{sc.title}</div>
              <div className="font-display text-lg leading-snug mb-3">{sc.visual_prompt}</div>
              <div className="mt-auto flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">Duration</span>
                {SECS.map((s) => (
                  <button key={s} onClick={() => onGenerate(i, sc.visual_prompt, s)}
                    disabled={busyIdx === i || isWorking}
                    className="text-xs px-3 py-1.5 rounded-full bg-white/[0.04] border hairline hover:bg-white/[0.08] disabled:opacity-40"
                    data-testid={`gen-scene-video-${i}-${s}s`}>
                    {s}s
                  </button>
                ))}
                {url && (
                  <a href={url} download className="text-xs ml-auto text-[#F5A623] inline-flex items-center gap-1 hover:underline" data-testid={`download-scene-video-${i}`}>
                    <Download size={12} /> Download
                  </a>
                )}
                {(v.status === "failed" || url) && !isWorking && (
                  <button onClick={() => onGenerate(i, sc.visual_prompt, "4")} className="text-xs text-white/50 hover:text-white inline-flex items-center gap-1">
                    <RefreshCw size={12} /> Retry
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ExportTab({ project, busy, onExport }) {
  const hasImages = Object.keys(project.scene_images || {}).length > 0;
  const ready = project.export_status === "ready" && project.export_url;
  const rendering = project.export_status === "rendering";
  const failed = project.export_status === "failed";
  const url = ready ? mediaUrl(project.export_url) : null;

  return (
    <div className="space-y-6" data-testid="export-tab">
      <div className="glass rounded-2xl p-8">
        <div className="flex items-start gap-3">
          <Clapperboard size={20} className="text-[#F5A623] mt-1" />
          <div className="flex-1">
            <div className="font-display text-2xl">Final cut — FFmpeg render</div>
            <p className="text-sm text-white/60 mt-2 max-w-2xl">
              Stitches every scene image into a 5s Ken-Burns clip and overlays your ElevenLabs voiceover. Outputs a polished 1280×720 MP4 ready to ship to TikTok, Reels or YouTube.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex items-center gap-2"><Check size={14} className={hasImages ? "text-[#F5A623]" : "text-white/30"} /> Scene visuals rendered ({Object.keys(project.scene_images || {}).length})</li>
              <li className="flex items-center gap-2"><Check size={14} className={project.voiceover_b64 ? "text-[#F5A623]" : "text-white/30"} /> Voiceover ready</li>
            </ul>
            <button onClick={onExport} disabled={busy || rendering || !hasImages} className="btn-amber mt-7 inline-flex items-center gap-2 disabled:opacity-50" data-testid="export-btn">
              {busy || rendering ? <Loader2 className="animate-spin" size={14} /> : <Film size={14} />}
              {rendering ? "Rendering…" : ready ? "Re-export" : "Export final MP4"}
            </button>
            {!hasImages && <div className="text-xs text-white/50 mt-3">Render at least one scene visual before exporting.</div>}
          </div>
        </div>
      </div>

      {(rendering || ready || failed) && (
        <div className="glass rounded-2xl p-6">
          <div className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-3">Export status</div>
          {rendering && (
            <div className="flex items-center gap-3">
              <Loader2 className="animate-spin text-[#F5A623]" size={18} />
              <div>
                <div className="font-display text-lg">Rendering…</div>
                <div className="text-sm text-white/50">Stitching scenes with FFmpeg. Hold tight.</div>
              </div>
            </div>
          )}
          {ready && (
            <div>
              <div className="mb-4">
                <video src={url} controls className="w-full rounded-xl border hairline" data-testid="export-player" />
              </div>
              <a href={url} download className="btn-amber inline-flex items-center gap-2 text-sm" data-testid="download-export-btn">
                <Download size={14} /> Download MP4
              </a>
            </div>
          )}
          {failed && (
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-red-400 mt-1" />
              <div>
                <div className="font-display text-lg">Render failed</div>
                <div className="text-sm text-white/60">Make sure scene visuals are rendered, then try again.</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
