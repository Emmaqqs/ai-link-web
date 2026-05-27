import Link from "next/link";
import Image from "next/image";
import { Brand } from "@/components/Brand";
import { ArrowLeft, MapPin, Store } from "lucide-react";

export default function MapaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-dvh bg-background text-foreground flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-foreground/10 bg-background/95 backdrop-blur-xl z-50 flex-shrink-0">
        <Brand variant="wordmark" size={26} className="shrink-0" />

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-foreground/5 border border-foreground/10">
          <MapPin className="w-3.5 h-3.5 text-brand flex-shrink-0" />
          <span className="text-xs font-semibold text-foreground/70 hidden xs:inline">Negocios cercanos</span>
          <span className="text-xs font-semibold text-foreground/70 xs:hidden">Mapa</span>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-foreground/[0.03] px-3 py-2 text-sm font-semibold text-foreground/75 hover:text-foreground hover:bg-foreground/[0.06] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Volver</span>
        </Link>
      </header>

      {/* Map fills remaining space */}
      <main className="flex-1 min-h-0 relative overflow-hidden flex flex-col">{children}</main>

      {/* Footer */}
      <footer className="flex-shrink-0 border-t border-foreground/10 bg-background/98 backdrop-blur-xl safe-area-bottom">
        <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2 min-w-0 group">
            <Image src="/logo.png" alt="AI-Link" width={24} height={24} className="object-contain flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
            <div className="min-w-0 hidden sm:block">
              <p className="text-xs font-black text-foreground/75 leading-none group-hover:text-foreground transition-colors">AI-Link</p>
              <p className="text-[10px] text-foreground/35 leading-none mt-0.5">Descubre negocios locales</p>
            </div>
          </Link>

          {/* CTA — registrar negocio */}
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-black uppercase tracking-wider text-black shadow-md shadow-brand/25 hover:brightness-110 active:scale-95 transition-all flex-shrink-0"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Registrar mi negocio</span>
          </Link>

          {/* Map credit */}
          <p className="hidden md:block text-[10px] text-foreground/30 flex-shrink-0">
            © OpenStreetMap
          </p>
        </div>
      </footer>
    </div>
  );
}
