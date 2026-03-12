import Link from "next/link";
import { Sparkles, ArrowRight, Zap, Target, Lock } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-black text-white font-sans flex flex-col items-center justify-center relative overflow-hidden">

      {/* Background Gradients */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-[20%] right-[10%] w-[60%] h-[60%] rounded-full bg-purple-900/20 blur-[150px]" />
        <div className="absolute top-[40%] -left-[10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[150px]" />
        <div className="absolute bottom-[0%] right-[30%] w-[40%] h-[40%] rounded-full bg-fuchsia-900/20 blur-[120px]" />
      </div>

      <main className="relative z-10 container mx-auto px-6 py-24 md:py-32 flex flex-col items-center text-center max-w-5xl">

        {/* Header Ribbon */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm mb-12 animate-fade-in-up">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="text-white/80 tracking-wide font-medium">Growth Engineering para Microempresas</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-5xl sm:text-7xl md:text-[9rem] font-black tracking-tighter mb-12 leading-[0.8] italic uppercase">
            <span className="text-white">Growth</span>
            <br />
            <span className="text-purple-600">Engineering.</span>
        </h1>

        <p className="text-lg md:text-2xl text-white/40 max-w-3xl mb-16 font-medium leading-relaxed">
          Democratizamos el Marketing de alto rendimiento. Transforma cualquier fotografía en un ecosistema digital completo con <span className="text-white">Inteligencia Artificial Neural</span> y Analíticas de Conversión.
        </p>

        {/* Call to Action */}
        <div className="flex flex-col sm:flex-row items-center gap-8 mb-32">
          <Link href="/login" className="group w-full sm:w-auto px-12 py-6 rounded-[2rem] flex items-center justify-center gap-4 font-black text-xl bg-white text-black hover:bg-purple-500 hover:text-white transition-all duration-500 hover:scale-105 active:scale-95 shadow-[0_20px_50px_rgba(255,255,255,0.1)]">
            LANZAR MI MARCA
            <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
          </Link>
          <div className="flex flex-col items-start gap-1">
            <div className="flex -space-x-3">
                 {[1,2,3,4].map(i => <div key={i} className="w-8 h-8 rounded-full border-2 border-black bg-white/10" />)}
            </div>
            <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">+500 NEGOCIOS ESCALANDO</p>
          </div>
        </div>

        {/* Platform Pillars */}
        <div className="grid md:grid-cols-3 gap-8 w-full">

          <div className="premium-card p-10 flex flex-col items-center md:items-start text-center md:text-left">
            <div className="w-16 h-16 bg-purple-500/10 rounded-3xl flex items-center justify-center mb-8 border border-purple-500/20">
              <Zap className="w-8 h-8 text-purple-400" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4 italic uppercase tracking-tighter">AI Copilot</h3>
            <p className="text-white/40 leading-relaxed font-medium">
              Análisis neural profundo que extrae metadatos y redacta copy persuasivo de nivel experto de forma instantánea.
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start text-center md:text-left p-8 bg-white/[0.02] border border-white/5 rounded-3xl backdrop-blur-sm">
            <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-6">
              <Target className="w-7 h-7 text-indigo-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">O2O Ecosystem</h3>
            <p className="text-white/50 leading-relaxed">
              Pasa del Offline al Online al instante. Cada render viene con una Micro-Landing Page auto-generada para tus embudos de ventas.
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start text-center md:text-left p-8 bg-white/[0.02] border border-white/5 rounded-3xl backdrop-blur-sm">
            <div className="w-14 h-14 bg-fuchsia-500/10 rounded-2xl flex items-center justify-center mb-6">
              <Lock className="w-7 h-7 text-fuchsia-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">SaaS Multi-Tenant</h3>
            <p className="text-white/50 leading-relaxed">
              Seguridad de grado empresarial (Row Level Security). Tus fotos, embudos e inventario están aislados protegiendo tu negocio.
            </p>
          </div>

        </div>

      </main>

      <footer className="relative z-10 py-8 border-t border-white/10 w-full text-center text-white/30 text-sm">
        Construido por AI-Link Marketing Suite © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
