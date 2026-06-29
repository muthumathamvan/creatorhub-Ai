import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Save, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [keyInput, setKeyInput] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => api.get("/admin/settings").then(({ data }) => setSettings(data));
  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/admin/settings", { openai_api_key: keyInput });
      setSettings(data);
      setKeyInput("");
      toast.success("OpenAI key saved");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Save failed");
    } finally { setSaving(false); }
  };

  const clearOverride = async () => {
    setSaving(true);
    try {
      await api.post("/admin/settings", { openai_api_key: "" });
      await load();
      toast.success("Override cleared — using environment key");
    } catch (e) {
      toast.error("Clear failed");
    } finally { setSaving(false); }
  };

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-3xl mx-auto" data-testid="admin-settings">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3 flex items-center gap-2"><ShieldCheck size={12} /> API Keys</div>
        <h1 className="font-display font-light text-4xl tracking-tight">Bring-your-own OpenAI key.</h1>
        <p className="text-white/60 mt-3 max-w-xl">
          Used for Sora 2 video generation. Stored encrypted at rest. Database override takes precedence over the environment value.
        </p>
      </motion.div>

      <div className="mt-10 glass rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-[#F5A623]/10 border border-[#F5A623]/30 grid place-items-center">
            <KeyRound size={16} className="text-[#F5A623]" />
          </div>
          <div>
            <div className="font-display text-lg">OpenAI API key</div>
            <div className="text-xs text-white/50">Used for Sora 2 (and future direct OpenAI calls).</div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white/[0.03] border hairline rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Currently active</div>
              <div className="font-mono text-sm" data-testid="active-key">
                {settings?.openai_api_key_set
                  ? settings.openai_api_key_masked
                  : <span className="text-white/40">Not configured</span>}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Source</div>
              <div className="text-xs text-[#F5A623]">{settings?.openai_api_key_source || "—"}</div>
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-2">Set / replace key</div>
            <input
              type="password"
              autoComplete="off"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="sk-proj-... (paste your OpenAI key)"
              className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 font-mono text-sm focus:outline-none focus:border-[#F5A623]/60"
              data-testid="openai-key-input"
            />
          </div>

          <div className="flex gap-3 flex-wrap">
            <button onClick={save} disabled={saving || !keyInput.trim()} className="btn-amber inline-flex items-center gap-2 disabled:opacity-50" data-testid="save-key-btn">
              {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />} Save key
            </button>
            {settings?.openai_api_key_source === "database" && (
              <button onClick={clearOverride} disabled={saving} className="btn-ghost text-sm inline-flex items-center gap-2" data-testid="clear-key-btn">
                Clear DB override (fall back to env)
              </button>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-white/50 bg-amber-500/[0.04] border border-amber-500/15 rounded-lg p-3">
            <AlertTriangle size={14} className="text-[#F5A623] shrink-0 mt-0.5" />
            <div>
              Sora 2 charges per second of video. Keep an eye on your OpenAI usage dashboard. Keys are never shown in full — only the first 7 / last 4 characters.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
