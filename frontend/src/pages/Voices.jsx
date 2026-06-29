import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import api from "@/lib/api";

export default function Voices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => { api.get("/voices").then(({ data }) => setVoices(data.voices)); }, []);
  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="voices-page">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">Voice Library</div>
        <h1 className="font-display font-light text-4xl tracking-tight">Studio-grade voices, instantly.</h1>
        <p className="text-white/60 mt-3 max-w-xl">Powered by ElevenLabs · Multilingual model with emotional control. Used inside any project&apos;s Voiceover step.</p>
      </motion.div>
      <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
        {voices.map((v) => (
          <div key={v.voice_id} className="glass rounded-2xl p-6" data-testid={`voice-card-${v.name}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="font-display text-xl">{v.name}</div>
              <Volume2 size={16} className="text-[#F5A623]" />
            </div>
            <div className="text-xs text-white/50">{v.gender} · {v.accent}</div>
            <div className="text-sm text-white/70 mt-3">{v.vibe}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
