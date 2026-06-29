import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export default function AuthPage({ mode = "login" }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const loc = useLocation();
  const { login, signup } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        await signup(form.name, form.email, form.password);
        toast.success("Welcome to CreatorHub.AI");
      } else {
        await login(form.email, form.password);
        toast.success("Welcome back.");
      }
      const next = new URLSearchParams(loc.search).get("next") || "/dashboard";
      navigate(next);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1400"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#050505] via-[#050505]/60 to-transparent" />
        <div className="absolute inset-0 p-14 flex flex-col justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-[#F5A623] grid place-items-center">
              <span className="font-display font-bold text-black text-lg">C</span>
            </div>
            <span className="font-display font-medium text-white text-lg">CreatorHub<span className="text-[#F5A623]">.AI</span></span>
          </Link>
          <div className="max-w-md">
            <div className="eyebrow mb-4">A Studio Without Walls</div>
            <div className="font-display text-3xl leading-tight">
              The cinematic AI studio behind tomorrow&apos;s most-watched campaigns.
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-8 md:p-16 bg-[#050505]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
          data-testid={isSignup ? "signup-form" : "login-form"}
        >
          <div className="eyebrow mb-3">{isSignup ? "Create your account" : "Welcome back"}</div>
          <h1 className="font-display text-4xl font-light tracking-tight">
            {isSignup ? "Make your first cinematic ad in minutes." : "Step back into the studio."}
          </h1>

          <form onSubmit={onSubmit} className="mt-10 space-y-5">
            {isSignup && (
              <Field
                label="Your name"
                type="text"
                required
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
                testid="auth-name"
              />
            )}
            <Field
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
              testid="auth-email"
            />
            <Field
              label="Password"
              type="password"
              required
              value={form.password}
              onChange={(v) => setForm({ ...form, password: v })}
              testid="auth-password"
              minLength={6}
            />

            <button
              type="submit"
              disabled={loading}
              className="btn-amber w-full inline-flex items-center justify-center gap-2 disabled:opacity-60"
              data-testid="auth-submit"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : null}
              {isSignup ? "Create account" : "Log in"} <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-8 text-sm text-white/60">
            {isSignup ? (
              <>Already have an account? <Link to="/login" className="text-[#F5A623] hover:underline">Log in</Link></>
            ) : (
              <>New here? <Link to="/signup" className="text-[#F5A623] hover:underline">Create an account</Link></>
            )}
          </div>
          <div className="mt-2 text-xs text-white/40">
            <Link to="/" className="hover:text-white">← Back to home</Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange, required, testid, minLength }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-[0.2em] text-white/50 mb-2">{label}</div>
      <input
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#F5A623]/60 focus:ring-1 focus:ring-[#F5A623]/30 transition-all"
        data-testid={testid}
      />
    </label>
  );
}
