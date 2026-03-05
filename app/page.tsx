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
        <h1 className="text-4xl sm:text-6xl md:text-8xl font-extrabold tracking-tight mb-8 leading-tight">
          <span className="bg-clip-text text-transparent bg-gradient-to-br from-white via-white to-white/40">
            Democratizamos el
          </span>
          <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400">
            Marketing Profesional.
          </span>
        </h1>

        <p className="text-lg md:text-2xl text-white/50 max-w-2xl mb-12 animate-fade-in-up animation-delay-200">
          Transforma cualquier fotografía analógica de tu producto en un ecosistema digital completo con Análisis con IA, Activos Publicitarios Dinámicos y Analíticas de Conversión.
        </p>

        {/* Call to Action */}
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-24 animate-fade-in-up animation-delay-300">
          <Link href="/login" className="w-full sm:w-auto px-10 py-5 rounded-2xl flex items-center justify-center gap-3 font-bold text-xl bg-white text-black hover:bg-gray-100 hover:scale-[1.02] transition-all duration-300 shadow-[0_0_50px_rgba(255,255,255,0.2)]">
            Entrar a la Suite
            <ArrowRight className="w-6 h-6" />
          </Link>
          <div className="text-white/40 text-sm italic">
            * Cero costos de diseño. <br className="sm:hidden" /> Cero curvas de aprendizaje.
          </div>
        </div>

        {/* Platform Pillars */}
        <div className="grid md:grid-cols-3 gap-6 w-full animate-fade-in-up animation-delay-400">

          <div className="flex flex-col items-center md:items-start text-center md:text-left p-8 bg-white/[0.02] border border-white/5 rounded-3xl backdrop-blur-sm">
            <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6">
              <Zap className="w-7 h-7 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">AI Copilot</h3>
            <p className="text-white/50 leading-relaxed">
              Google Gemini 2.5 analiza la foto, extrae metadatos y redacta el copy persuasivo mediante arquitectura asíncrona experta.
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
