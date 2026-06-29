import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Wand2 } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

const STYLES = ["Luxury", "Corporate", "Viral", "Cinematic", "Emotional", "Educational"];
const PLATFORMS = ["TikTok", "Instagram", "Facebook", "YouTube", "LinkedIn"];
const GOALS = ["Sell my product", "Generate ad", "Product launch", "Investor pitch", "Social campaign"];

export default function NewProject() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    product_name: "",
    product_description: "",
    target_audience: "",
    goal: GOALS[0],
    platform: PLATFORMS[0],
    style: "Cinematic",
  });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/projects", form);
      toast.success("Project created");
      navigate(`/dashboard/projects/${data.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-4xl mx-auto" data-testid="new-project-page">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">New Project</div>
        <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight">
          Brief the studio.
        </h1>
        <p className="text-white/60 mt-3 max-w-xl">Tell us what you&apos;re selling. CreatorHub takes it from idea to final cut.</p>
      </motion.div>

      <form onSubmit={submit} className="mt-10 space-y-6">
        <FormRow label="Product or service name">
          <input
            type="text" required
            value={form.product_name}
            onChange={(e) => setForm({ ...form, product_name: e.target.value })}
            placeholder="e.g. Halo Sleep Earbuds"
            className="inp"
            data-testid="form-product-name"
          />
        </FormRow>

        <FormRow label="Product description">
          <textarea
            required
            rows={4}
            value={form.product_description}
            onChange={(e) => setForm({ ...form, product_description: e.target.value })}
            placeholder="Premium noise-isolating earbuds that lull users to sleep with AI-generated soundscapes."
            className="inp"
            data-testid="form-product-description"
          />
        </FormRow>

        <FormRow label="Target audience">
          <input
            required
            type="text"
            value={form.target_audience}
            onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
            placeholder="Urban professionals aged 25-40 who struggle with sleep."
            className="inp"
            data-testid="form-target-audience"
          />
        </FormRow>

        <div className="grid md:grid-cols-3 gap-5">
          <FormRow label="Goal">
            <select className="inp" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} data-testid="form-goal">
              {GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </FormRow>
          <FormRow label="Platform">
            <select className="inp" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} data-testid="form-platform">
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </FormRow>
          <FormRow label="Style">
            <select className="inp" value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} data-testid="form-style">
              {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormRow>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {STYLES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setForm({ ...form, style: s })}
              className={`text-xs px-4 py-2 rounded-full border transition-all ${
                form.style === s ? "bg-[#F5A623] text-black border-[#F5A623]" : "bg-white/[0.04] text-white/70 border-white/10 hover:text-white"
              }`}
              data-testid={`style-pill-${s.toLowerCase()}`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="pt-4">
          <button
            type="submit"
            disabled={loading}
            className="btn-amber inline-flex items-center gap-2 disabled:opacity-60"
            data-testid="create-project-submit"
          >
            {loading ? <Loader2 className="animate-spin" size={16} /> : <Wand2 size={16} />}
            Create project <ArrowRight size={14} />
          </button>
        </div>
      </form>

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
        select.inp option { background: #0a0a0a; color: white; }
      `}</style>
    </div>
  );
}

function FormRow({ label, children }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-2">{label}</div>
      {children}
    </label>
  );
}
