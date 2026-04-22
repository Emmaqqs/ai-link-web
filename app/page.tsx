import Link from "next/link";
import { Sparkles, ArrowRight, Camera, Globe, Shield, Star, CheckCircle } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-black text-white font-sans flex flex-col items-center justify-center relative overflow-hidden">

      {/* Background Gradients */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-[20%] right-[10%] w-[60%] h-[60%] rounded-full bg-brand/10 blur-[150px]" />
        <div className="absolute top-[40%] -left-[10%] w-[50%] h-[50%] rounded-full bg-marketing/10 blur-[150px]" />
        <div className="absolute bottom-[0%] right-[30%] w-[40%] h-[40%] rounded-full bg-brand/20 blur-[120px]" />
      </div>

      <main className="relative z-10 container mx-auto px-6 py-24 md:py-32 flex flex-col items-center text-center max-w-5xl">

        {/* Header Ribbon */}
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold mb-12 animate-fade-in-up">
          <Sparkles className="w-4 h-4 text-brand" />
          <span className="text-white/80 tracking-wide">Tu negocio en internet, fácil y rápido</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-5xl sm:text-7xl md:text-[8rem] font-black tracking-tighter mb-8 leading-[0.85] italic uppercase text-glow-brand">
            <span className="text-white">Vende</span>
            <br />
            <span className="text-brand">Más.</span>
        </h1>

        <p className="text-lg md:text-2xl text-white/50 max-w-2xl mb-6 font-medium leading-relaxed">
          Toma una foto de tu producto y <span className="text-white font-bold">nosotros hacemos el resto</span>: creamos tu anuncio, tu página web y tu link de venta.
        </p>

        {/* Simple steps row */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16 text-sm text-white/40">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-success" />
            <span>Sin conocimientos técnicos</span>
          </div>
          <div className="w-1 h-1 rounded-full bg-white/20 hidden sm:block" />
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-success" />
            <span>Listo en segundos</span>
          </div>
          <div className="w-1 h-1 rounded-full bg-white/20 hidden sm:block" />
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-success" />
            <span>100% gratis para empezar</span>
          </div>
        </div>

        {/* Call to Action */}
        <div className="flex flex-col sm:flex-row items-center gap-8 mb-32">
          <Link href="/login" className="marketing-button-primary scale-110 sm:scale-125 hover:scale-[1.35] transition-transform duration-500 py-6 px-14 group">
            EMPEZAR AHORA
            <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
          </Link>
          <div className="flex flex-col items-start gap-1">
            <div className="flex -space-x-3">
                 {[1,2,3,4].map(i => <div key={i} className="w-8 h-8 rounded-full border-2 border-black bg-brand/20" />)}
            </div>
            <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">+500 negocios ya lo usan</p>
          </div>
        </div>

        {/* How it Works - Simple 3-step */}
        <div className="w-full mb-16">
          <h2 className="text-2xl md:text-3xl font-black tracking-tighter italic uppercase text-center mb-4">
            ¿Cómo <span className="text-brand">funciona</span>?
          </h2>
          <p className="text-white/40 text-center mb-12 max-w-lg mx-auto">Solo 3 pasos. Sin complicaciones.</p>
        </div>

        {/* Platform Pillars */}
        <div className="grid md:grid-cols-3 gap-8 w-full">

          <div className="premium-card p-10 flex flex-col items-center md:items-start text-center md:text-left group">
            <div className="w-16 h-16 bg-brand/10 rounded-3xl flex items-center justify-center mb-8 border border-brand/20 group-hover:scale-110 transition-transform">
              <Camera className="w-8 h-8 text-brand" />
            </div>
            <div className="text-brand font-black text-xs uppercase tracking-widest mb-2">Paso 1</div>
            <h3 className="text-2xl font-black text-white mb-4 italic uppercase tracking-tighter">Sube una Foto</h3>
            <p className="text-white/40 leading-relaxed font-medium">
              Toma una foto de tu producto con tu celular. No importa si no es profesional, nuestra IA la mejora automáticamente.
            </p>
          </div>

          <div className="premium-card p-10 flex flex-col items-center md:items-start text-center md:text-left group">
            <div className="w-16 h-16 bg-marketing/10 rounded-3xl flex items-center justify-center mb-8 border border-marketing/20 group-hover:scale-110 transition-transform">
              <Sparkles className="w-8 h-8 text-marketing" />
            </div>
            <div className="text-marketing font-black text-xs uppercase tracking-widest mb-2">Paso 2</div>
            <h3 className="text-2xl font-black text-white mb-4 italic uppercase tracking-tighter">La IA lo Crea Todo</h3>
            <p className="text-white/40 leading-relaxed font-medium">
              Generamos automáticamente: una imagen profesional de anuncio, una descripción persuasiva y una página web para tu producto.
            </p>
          </div>

          <div className="premium-card p-10 flex flex-col items-center md:items-start text-center md:text-left group">
            <div className="w-16 h-16 bg-success/10 rounded-3xl flex items-center justify-center mb-8 border border-success/20 group-hover:scale-110 transition-transform">
              <Globe className="w-8 h-8 text-success" />
            </div>
            <div className="text-success font-black text-xs uppercase tracking-widest mb-2">Paso 3</div>
            <h3 className="text-2xl font-black text-white mb-4 italic uppercase tracking-tighter">Comparte y Vende</h3>
            <p className="text-white/40 leading-relaxed font-medium">
              Comparte tu link en WhatsApp, Facebook o Instagram. Tus clientes ven el producto y te contactan directo para comprar.
            </p>
          </div>

        </div>

        {/* Trust section */}
        <div className="mt-24 w-full max-w-2xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 text-white/30 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span>Tus datos están protegidos</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5" />
              <span>Tecnología de Google AI</span>
            </div>
          </div>
        </div>

      </main>

      <footer className="relative z-10 py-8 border-t border-white/10 w-full text-center text-white/30 text-sm">
        Hecho con ❤️ por AI-Link © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
