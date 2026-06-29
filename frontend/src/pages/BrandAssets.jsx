import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Upload, Loader2, Save, Trash2, Palette, AlertCircle, Check } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
const PRESET_COLORS = [
  "#F5A623", "#FF3B30", "#FF2D55", "#AF52DE", "#5856D6",
  "#0A84FF", "#30D158", "#FFD60A", "#FFFFFF", "#0A0A0A",
];

export default function BrandAssets() {
  const [kit, setKit] = useState({
    brand_name: "",
    tagline: "",
    logo_b64: "",
    logo_mime: "",
    primary_color: "#F5A623",
    accent_color: "#FFC462",
    website: "",
    voice_tone: "",
  });
  const [original, setOriginal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api.get("/brand-kit").then(({ data }) => {
      setKit((prev) => {
        const next = { ...prev, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null)) };
        setOriginal(JSON.stringify(next));
        return next;
      });
      setLoading(false);
    });
  }, []);

  const dirty = original !== null && JSON.stringify(kit) !== original;

  const onPickFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please pick an image file");
    if (file.size > MAX_LOGO_BYTES) return toast.error("Logo must be under 2MB");
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const [, b64] = result.split(",");
      setKit((k) => ({ ...k, logo_b64: b64, logo_mime: file.type }));
    };
    reader.readAsDataURL(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onPickFile(file);
  };

  const clearLogo = () => setKit((k) => ({ ...k, logo_b64: "", logo_mime: "" }));

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/brand-kit", kit);
      const next = { ...kit, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null)) };
      setKit(next);
      setOriginal(JSON.stringify(next));
      toast.success("Brand kit saved");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Save failed");
    } finally { setSaving(false); }
  };

  const reset = async () => {
    if (!confirm("Clear your entire brand kit?")) return;
    await api.delete("/brand-kit");
    const empty = { brand_name: "", tagline: "", logo_b64: "", logo_mime: "", primary_color: "#F5A623", accent_color: "#FFC462", website: "", voice_tone: "" };
    setKit(empty);
    setOriginal(JSON.stringify(empty));
    toast.success("Brand kit cleared");
  };

  if (loading) return <div className="p-12"><Loader2 className="animate-spin text-[#F5A623]" /></div>;

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="brand-assets-page">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3 flex items-center gap-2"><Palette size={12} /> Brand Kit</div>
        <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight">Lock your brand, everywhere.</h1>
        <p className="text-white/60 mt-3 max-w-xl">
          Upload your logo, tagline and palette once. CreatorHub will apply them to every script, scene, voiceover and export — so every video feels unmistakably yours.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-10">
        {/* Left: editor */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass rounded-2xl p-7" data-testid="brand-identity-card">
            <div className="font-display text-xl mb-1">Identity</div>
            <p className="text-xs text-white/50 mb-6">Used as the headline + footer signature on every generated film.</p>
            <div className="space-y-5">
              <Field label="Brand name">
                <input
                  value={kit.brand_name || ""}
                  onChange={(e) => setKit({ ...kit, brand_name: e.target.value })}
                  placeholder="e.g. Halo Audio"
                  className="inp"
                  data-testid="brand-name-input"
                  maxLength={64}
                />
              </Field>
              <Field label="Tagline">
                <input
                  value={kit.tagline || ""}
                  onChange={(e) => setKit({ ...kit, tagline: e.target.value })}
                  placeholder="e.g. Engineered for the deepest sleep of your life."
                  className="inp"
                  data-testid="brand-tagline-input"
                  maxLength={120}
                />
                <div className="text-[10px] text-white/30 mt-1.5 text-right">{(kit.tagline || "").length}/120</div>
              </Field>
              <Field label="Website (optional)">
                <input
                  value={kit.website || ""}
                  onChange={(e) => setKit({ ...kit, website: e.target.value })}
                  placeholder="haloaudio.com"
                  className="inp"
                  data-testid="brand-website-input"
                />
              </Field>
              <Field label="Voice tone (optional)">
                <input
                  value={kit.voice_tone || ""}
                  onChange={(e) => setKit({ ...kit, voice_tone: e.target.value })}
                  placeholder="Confident, witty, never corporate."
                  className="inp"
                  data-testid="brand-tone-input"
                />
              </Field>
            </div>
          </div>

          <div className="glass rounded-2xl p-7" data-testid="brand-logo-card">
            <div className="font-display text-xl mb-1">Logo</div>
            <p className="text-xs text-white/50 mb-6">PNG, JPG or SVG · up to 2MB · transparent recommended.</p>

            {kit.logo_b64 ? (
              <div className="flex items-center gap-5 flex-wrap">
                <div className="h-28 w-28 rounded-xl bg-white grid place-items-center p-4 shrink-0 border hairline">
                  <img
                    src={`data:${kit.logo_mime || "image/png"};base64,${kit.logo_b64}`}
                    alt="Brand logo"
                    className="max-h-full max-w-full object-contain"
                    data-testid="brand-logo-preview"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <button onClick={() => fileRef.current?.click()} className="btn-ghost text-sm inline-flex items-center gap-2" data-testid="replace-logo-btn">
                    <Upload size={14} /> Replace logo
                  </button>
                  <button onClick={clearLogo} className="text-xs text-white/50 hover:text-red-400 inline-flex items-center gap-2" data-testid="clear-logo-btn">
                    <Trash2 size={12} /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                className="w-full rounded-2xl border-2 border-dashed border-white/15 hover:border-[#F5A623]/40 hover:bg-white/[0.02] transition-colors py-12 grid place-items-center gap-3"
                data-testid="upload-logo-dropzone"
              >
                <div className="h-12 w-12 rounded-full bg-[#F5A623]/10 border border-[#F5A623]/30 grid place-items-center">
                  <Upload size={18} className="text-[#F5A623]" />
                </div>
                <div className="font-display text-lg">Drop logo here</div>
                <div className="text-xs text-white/50">or click to browse</div>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              hidden
              onChange={(e) => onPickFile(e.target.files?.[0])}
              data-testid="logo-file-input"
            />
          </div>

          <div className="glass rounded-2xl p-7" data-testid="brand-color-card">
            <div className="font-display text-xl mb-1">Palette</div>
            <p className="text-xs text-white/50 mb-6">Used for on-screen text, accents, end-cards and CTA buttons.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ColorField
                label="Primary"
                value={kit.primary_color || "#F5A623"}
                onChange={(c) => setKit({ ...kit, primary_color: c })}
                testid="primary-color"
              />
              <ColorField
                label="Accent"
                value={kit.accent_color || "#FFC462"}
                onChange={(c) => setKit({ ...kit, accent_color: c })}
                testid="accent-color"
              />
            </div>
            <div className="mt-5">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Quick picks</div>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setKit({ ...kit, primary_color: c })}
                    className={`h-7 w-7 rounded-full border-2 ${kit.primary_color === c ? "border-white" : "border-white/10"}`}
                    style={{ background: c }}
                    title={c}
                    data-testid={`preset-color-${c.replace("#", "")}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3 flex-wrap items-center pt-2">
            <button
              onClick={save}
              disabled={saving || !dirty}
              className="btn-amber inline-flex items-center gap-2 disabled:opacity-50"
              data-testid="save-brand-kit-btn"
            >
              {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
              {dirty ? "Save brand kit" : "Saved"}
            </button>
            <button onClick={reset} className="btn-ghost text-sm" data-testid="reset-brand-kit-btn">Reset</button>
            {!dirty && original && (
              <span className="text-xs text-[#F5A623] inline-flex items-center gap-1.5"><Check size={12} /> All changes saved</span>
            )}
          </div>
        </div>

        {/* Right: live preview */}
        <div className="lg:col-span-2">
          <div className="sticky top-8">
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-3">Live preview</div>
            <PreviewCard kit={kit} />
            <div className="glass rounded-2xl p-5 mt-4 flex items-start gap-3" data-testid="brand-tip">
              <AlertCircle size={14} className="text-[#F5A623] mt-0.5 shrink-0" />
              <div className="text-xs text-white/60">
                Once saved, every new project script and end-card will automatically credit <span className="text-white">{kit.brand_name || "your brand"}</span>.
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .inp {
          width: 100%;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          padding: 12px 14px;
          color: white;
          outline: none;
          font-family: inherit;
        }
        .inp:focus { border-color: rgba(245,166,35,0.6); box-shadow: 0 0 0 1px rgba(245,166,35,0.3); }
      `}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-2">{label}</div>
      {children}
    </label>
  );
}

function ColorField({ label, value, onChange, testid }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-2">{label}</div>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-14 rounded-lg cursor-pointer bg-transparent border border-white/10"
          data-testid={`${testid}-picker`}
        />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="inp font-mono text-sm"
          data-testid={`${testid}-hex`}
        />
      </div>
    </div>
  );
}

function PreviewCard({ kit }) {
  const primary = kit.primary_color || "#F5A623";
  const accent = kit.accent_color || "#FFC462";
  return (
    <div
      className="relative rounded-2xl overflow-hidden border hairline aspect-[4/5] bg-[#0a0a0a]"
      data-testid="brand-preview"
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{ background: `radial-gradient(120% 80% at 80% 0%, ${primary}, transparent 50%), radial-gradient(120% 80% at 0% 100%, ${accent}, transparent 50%)` }}
      />
      <div className="relative h-full flex flex-col justify-between p-7">
        <div className="flex items-center justify-between">
          {kit.logo_b64 ? (
            <div className="h-10 max-w-[140px] bg-white/95 rounded px-2 py-1 grid place-items-center">
              <img
                src={`data:${kit.logo_mime || "image/png"};base64,${kit.logo_b64}`}
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            </div>
          ) : (
            <div className="h-10 w-10 rounded-md grid place-items-center font-display font-bold text-lg" style={{ background: primary, color: "#0a0a0a" }}>
              {(kit.brand_name || "C")[0]?.toUpperCase()}
            </div>
          )}
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">End card</span>
        </div>
        <div>
          <div className="font-display text-3xl leading-tight" style={{ letterSpacing: "-0.02em" }}>
            {kit.brand_name || "Your Brand"}
          </div>
          <div className="text-sm text-white/70 mt-2 leading-snug">
            {kit.tagline || "Your tagline appears here on every export."}
          </div>
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium" style={{ background: primary, color: "#0a0a0a" }}>
            {kit.website || "yourbrand.com"}
          </div>
        </div>
      </div>
    </div>
  );
}
