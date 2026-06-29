import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Sparkles, Play, ArrowRight, Wand2, Film, Mic2, Layers, Rocket,
  Check, Quote, Clapperboard, ImageIcon, Globe, ShieldCheck
} from "lucide-react";
import Navbar from "@/components/Navbar";

const SHOWCASE = [
  { title: "Luxury Auto · 30s", category: "Automotive", img: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/auto.mp4` },
  { title: "Hero Sneaker Drop", category: "Fashion", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/fashion.mp4` },
  { title: "SaaS · Series B Pitch", category: "SaaS", img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/saas.mp4` },
  { title: "Penthouse Walkthrough", category: "Real Estate", img: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/sample.mp4` },
  { title: "Skincare · UGC", category: "Beauty", img: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/motion.mp4` },
  { title: "Coffee · 15s Ad", category: "F&B", img: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900", video: `${process.env.REACT_APP_BACKEND_URL}/api/showcase/pexels1.mp4` },
];

const HOW = [
  { icon: Sparkles, title: "Brief your product", caption: "Drop a product name, audience and goal. CreatorHub absorbs your brand voice." },
  { icon: Wand2, title: "AI writes the script", caption: "GPT-5.2 generates Hollywood-grade scripts — hook, story, problem, CTA." },
  { icon: Film, title: "Scenes are storyboarded", caption: "Six cinematic scenes with camera moves, music and voiceover lines." },
  { icon: ImageIcon, title: "Visuals are generated", caption: "gpt-image-1 renders premium scene visuals — no stock footage required." },
  { icon: Mic2, title: "Voice is performed", caption: "ElevenLabs delivers studio-grade narration with emotional control." },
  { icon: Rocket, title: "Export in any format", caption: "TikTok, Reels, YouTube, OOH — production-quality video, in minutes." },
];

const FEATURES = [
  { icon: Clapperboard, title: "Cinematic Director Agent", body: "An orchestration of AI agents handle story, scenes, visuals and pacing — like a film crew on demand." },
  { icon: Layers, title: "Brand Kit baked in", body: "Logos, palettes, fonts, products and tone are auto-applied across every render." },
  { icon: Globe, title: "100+ voices · 30+ languages", body: "Localize a single concept into dozens of markets in a single click." },
  { icon: ShieldCheck, title: "Enterprise-grade", body: "SOC-class data hygiene, brand-safe outputs, watermark-free exports." },
];

const PRICING = [
  { name: "Starter", price: "$0", period: "/forever", credits: "50 credits / mo", cta: "Start free", highlight: false, features: ["AI script & scenes", "5 voice renders", "720p exports", "1 brand kit"] },
  { name: "Professional", price: "$49", period: "/month", credits: "500 credits / mo", cta: "Start pro", highlight: true, features: ["Everything in Starter", "50 voice renders", "1080p + 2K exports", "5 brand kits", "Priority queue"] },
  { name: "Agency", price: "$199", period: "/month", credits: "2,000 credits / mo", cta: "Talk to sales", highlight: false, features: ["Everything in Pro", "Unlimited voices", "4K exports", "Team seats", "API access"] },
];

const TESTIMONIALS = [
  { quote: "We replaced a 6-person production crew with CreatorHub for our weekly drops.", name: "Lena K.", role: "Head of Brand, Apex Coffee" },
  { quote: "Hollywood quality, scrappy timeline. The script + scene engine is unreal.", name: "Marcus D.", role: "Founder, Northbound Studio" },
  { quote: "We launched 12 localized variants of one ad in a single afternoon.", name: "Priya S.", role: "Growth Lead, Lumen Skincare" },
];

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } };

export default function Landing() {
  return (
    <div className="bg-[#050505] text-white min-h-screen">
      <Navbar />

      {/* HERO */}
      <section className="relative pt-32 pb-24 overflow-hidden" data-testid="hero-section">
        <div className="absolute inset-0 -z-10">
          <img
            src="https://images.pexels.com/photos/5973794/pexels-photo-5973794.jpeg"
            alt=""
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/40 via-[#050505]/80 to-[#050505]" />
        </div>

        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <motion.div
            initial="hidden" animate="show"
            transition={{ staggerChildren: 0.12, delayChildren: 0.1 }}
            className="max-w-4xl"
          >
            <motion.div variants={fadeUp} className="eyebrow mb-6 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F5A623] inline-block" />
              Cinematic AI Video Studio
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="font-display font-light text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[1.02]"
              data-testid="hero-headline"
            >
              Create <span className="amber-text italic">Hollywood-quality</span> AI videos
              <br className="hidden md:block" /> in <span className="amber-text italic">minutes</span>, not weeks.
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-8 text-lg text-white/70 max-w-2xl leading-relaxed"
            >
              Generate cinematic product ads, brand films, UGC, explainers and launch trailers — scripted, storyboarded, voiced and rendered by autonomous AI agents.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-10 flex flex-wrap gap-4">
              <Link to="/signup" className="btn-amber inline-flex items-center gap-2" data-testid="hero-cta-create">
                Create your first video <ArrowRight size={18} />
              </Link>
              <a href="#showcase" className="btn-ghost inline-flex items-center gap-2" data-testid="hero-cta-watch">
                <Play size={16} /> Watch the showreel
              </a>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-14 grid grid-cols-3 max-w-xl gap-8 text-left">
              {[
                { k: "12M+", l: "Renders shipped" },
                { k: "180+", l: "Brands worldwide" },
                { k: "98.7%", l: "First-take approval" },
              ].map((s) => (
                <div key={s.k}>
                  <div className="font-display text-3xl">{s.k}</div>
                  <div className="text-xs text-white/50 uppercase tracking-widest mt-1">{s.l}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* CLIENT MARQUEE */}
      <section className="border-y hairline py-8 overflow-hidden">
        <div className="scroll-fade-mask">
          <div className="flex gap-14 items-center animate-[scroll_30s_linear_infinite] whitespace-nowrap">
            {["NIKE", "TESLA", "APPLE", "MERCEDES", "COCA-COLA", "ADIDAS", "NETFLIX", "SPOTIFY", "AIRBNB", "STRIPE"].concat(["NIKE","TESLA","APPLE","MERCEDES","COCA-COLA","ADIDAS","NETFLIX","SPOTIFY","AIRBNB","STRIPE"]).map((b, i) => (
              <span key={i} className="font-display font-light text-2xl tracking-widest text-white/40">{b}</span>
            ))}
          </div>
        </div>
        <style>{`@keyframes scroll { from { transform: translateX(0);} to { transform: translateX(-50%);} }`}</style>
      </section>

      {/* SHOWCASE */}
      <section id="showcase" className="py-24 md:py-32" data-testid="showcase-section">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="eyebrow mb-3">The Showreel</div>
              <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight max-w-2xl">
                A streaming-grade showcase of AI-generated work.
              </h2>
            </div>
            <p className="text-white/60 max-w-md">Every frame below was generated, edited and voiced inside CreatorHub. No camera crew. No edit bay.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SHOWCASE.map((s, idx) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.05 }}
                onMouseEnter={(e) => {
                  const v = e.currentTarget.querySelector("video");
                  if (v) { v.currentTime = 0; v.play().catch(() => {}); }
                }}
                onMouseLeave={(e) => {
                  const v = e.currentTarget.querySelector("video");
                  if (v) { v.pause(); }
                }}
                className="group relative overflow-hidden rounded-2xl border hairline aspect-[4/5] cursor-pointer"
                data-testid={`showcase-card-${idx}`}
              >
                <img src={s.img} alt={s.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                {s.video && (
                  <video
                    src={s.video}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster={s.img}
                    className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    data-testid={`showcase-video-${idx}`}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <div className="text-[10px] uppercase tracking-[0.25em] text-[#F5A623] mb-2">{s.category}</div>
                  <div className="font-display text-xl">{s.title}</div>
                </div>
                <div className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white/10 backdrop-blur grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play size={14} className="text-white" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-24 md:py-32 border-t hairline" data-testid="how-section">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-3xl mb-16">
            <div className="eyebrow mb-3">The Process</div>
            <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight">
              From <span className="amber-text italic">idea</span> to <span className="amber-text italic">final cut</span> in six moves.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {HOW.map((h, i) => (
              <motion.div
                key={h.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
                className="glass rounded-2xl p-8 hover:bg-white/[0.05] transition-colors"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="h-12 w-12 rounded-xl bg-[#F5A623]/10 border border-[#F5A623]/30 grid place-items-center">
                    <h.icon size={20} className="text-[#F5A623]" />
                  </div>
                  <span className="text-xs text-white/30 font-mono">0{i + 1}</span>
                </div>
                <div className="font-display text-xl mb-2">{h.title}</div>
                <div className="text-sm text-white/60 leading-relaxed">{h.caption}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURE BENTO */}
      <section className="py-24 md:py-32 border-t hairline">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <div className="eyebrow mb-3">Why CreatorHub</div>
              <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight">
                A film studio that fits in a browser tab.
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            <div className="md:col-span-4 relative rounded-2xl overflow-hidden border hairline min-h-[360px]">
              <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1400" alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#050505] via-[#050505]/70 to-transparent" />
              <div className="relative p-10 h-full flex flex-col justify-end">
                <div className="font-display text-3xl max-w-md">A control room for every shot you ship.</div>
                <div className="text-white/60 mt-3 max-w-md">Storyboard, brand kits, voice library, exports — all in a Linear-grade interface designed for creative teams.</div>
              </div>
            </div>
            {FEATURES.map((f, i) => (
              <div key={f.title} className={`glass rounded-2xl p-8 ${i === 0 ? "md:col-span-2" : "md:col-span-2"}`}>
                <div className="h-10 w-10 rounded-lg bg-white/5 border hairline grid place-items-center mb-5">
                  <f.icon size={18} className="text-[#F5A623]" />
                </div>
                <div className="font-display text-lg mb-2">{f.title}</div>
                <div className="text-sm text-white/60 leading-relaxed">{f.body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-24 md:py-32 border-t hairline">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-2xl mb-12">
            <div className="eyebrow mb-3">Field reports</div>
            <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight">
              Trusted by the most demanding creative teams.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="glass rounded-2xl p-8">
                <Quote size={20} className="text-[#F5A623] mb-4" />
                <p className="font-display text-xl leading-snug mb-6">&ldquo;{t.quote}&rdquo;</p>
                <div className="text-sm">{t.name}</div>
                <div className="text-xs text-white/50">{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-24 md:py-32 border-t hairline" data-testid="pricing-section">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="eyebrow mb-3">Pricing</div>
            <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight">
              Studio-grade output. Startup-friendly pricing.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl p-8 border ${
                  p.highlight ? "bg-[#F5A623]/[0.05] border-[#F5A623]/40 amber-glow" : "glass"
                }`}
                data-testid={`pricing-${p.name.toLowerCase()}`}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-8 text-[10px] tracking-[0.25em] uppercase font-bold bg-[#F5A623] text-black px-3 py-1 rounded-full">
                    Most loved
                  </div>
                )}
                <div className="font-display text-lg">{p.name}</div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-5xl">{p.price}</span>
                  <span className="text-white/50">{p.period}</span>
                </div>
                <div className="text-sm text-white/60 mt-2">{p.credits}</div>
                <Link to="/signup" className={`mt-6 inline-flex items-center justify-center w-full ${p.highlight ? "btn-amber" : "btn-ghost"}`}>
                  {p.cta}
                </Link>
                <ul className="mt-8 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-white/80">
                      <Check size={16} className="text-[#F5A623] mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-24 md:py-32 border-t hairline">
        <div className="max-w-5xl mx-auto px-6 md:px-10 text-center">
          <h2 className="font-display font-light text-5xl sm:text-6xl tracking-tighter leading-[1.05]">
            Your next campaign is one prompt away.
          </h2>
          <p className="text-white/60 max-w-xl mx-auto mt-6">
            Join the studios shipping cinematic video at the pace of culture.
          </p>
          <div className="mt-10 flex flex-wrap gap-4 justify-center">
            <Link to="/signup" className="btn-amber inline-flex items-center gap-2" data-testid="final-cta">
              Start creating <ArrowRight size={18} />
            </Link>
            <a href="#showcase" className="btn-ghost">Browse the showreel</a>
          </div>
        </div>
      </section>

      <footer className="border-t hairline py-10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col md:flex-row gap-4 items-center justify-between text-sm text-white/40">
          <div>© {new Date().getFullYear()} CreatorHub.AI — Built for cinematic minds.</div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}