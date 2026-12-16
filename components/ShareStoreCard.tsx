"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { Share2, Printer, Download, Copy, ExternalLink, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";

interface ShareStoreCardProps {
  profile: {
    id: string;
    nombre_negocio: string;
    store_username?: string;
    logo_url?: string;
    color_marca?: string;
    eslogan?: string;
  };
}

export function ShareStoreCard({ profile }: ShareStoreCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMounted(true); }, []);

  const storeId = profile.store_username || profile.id;
  const siteBase = typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_SITE_URL || "https://ai-link.app");
  const storeUrl = `${siteBase}/store/${storeId}`;
  const hasUsername = !!profile.store_username;
  const brandColor = profile.color_marca || "#FF4D00";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(storeUrl);
      toast.success("Link copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el link");
    }
  };

  const handlePrint = () => window.print();

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 3 });
      const link = document.createElement("a");
      link.download = `tienda-${storeId}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Imagen descargada");
    } catch {
      toast.error("Error al descargar imagen. Intenta de nuevo.");
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: profile.nombre_negocio,
        text: `Visita mi tienda: ${profile.nombre_negocio}`,
        url: storeUrl,
      });
    } catch {
      // user cancelled — silent
    }
  };

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center justify-between px-6 py-5 rounded-2xl bg-brand/10 border border-brand/20 hover:bg-brand/15 transition-all group"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand/15 flex items-center justify-center shrink-0">
            <Share2 className="w-6 h-6 text-brand" />
          </div>
          <div className="text-left">
            <p className="font-black text-sm uppercase tracking-widest text-foreground">Compartir mi tienda</p>
            <p className="text-xs text-gray-500 dark:text-white/50 font-medium mt-0.5">QR imprimible · link directo · descarga PNG</p>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-gray-400 dark:text-white/30 group-hover:text-brand transition-colors shrink-0" />
      </button>

      {/* Modal — rendered in portal to escape backdrop-filter stacking context */}
      {isOpen && mounted && createPortal(
        <div
          className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-4"
          onClick={() => setIsOpen(false)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative bg-card border border-gray-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Close */}
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 w-8 h-8 z-10 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-500 dark:text-white/60 hover:bg-gray-200 dark:hover:bg-white/20 hover:text-gray-900 dark:hover:text-white transition-colors text-sm font-bold"
            >
              ✕
            </button>

            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-gray-200 dark:border-white/10">
              <h2 className="text-xl font-black italic uppercase tracking-tighter text-foreground">Compartir mi tienda</h2>
              <p className="text-sm text-gray-500 dark:text-white/50 font-medium mt-1">Imprime o comparte tu código QR</p>
            </div>

            <div className="p-6 space-y-4">
              {/* Username warning */}
              {!hasUsername && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-marketing/10 border border-marketing/20">
                  <AlertCircle className="w-4 h-4 text-marketing shrink-0 mt-0.5" />
                  <p className="text-xs text-marketing font-bold leading-relaxed">
                    Configura un username en la sección &quot;Link de tienda&quot; para tener una URL corta y fácil de compartir.
                  </p>
                </div>
              )}

              {/* QR Card — this is what gets downloaded */}
              <div
                ref={cardRef}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-lg mx-auto"
                style={{ maxWidth: 300 }}
              >
                {/* Card header with brand color */}
                <div
                  className="px-5 py-5 flex flex-col items-center gap-2"
                  style={{ backgroundColor: brandColor }}
                >
                  {profile.logo_url ? (
                    <img
                      src={profile.logo_url}
                      alt="Logo"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-white"
                      style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                    >
                      {profile.nombre_negocio?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <h3 className="text-white font-black text-lg tracking-tight text-center leading-tight">
                    {profile.nombre_negocio}
                  </h3>
                  {profile.eslogan && (
                    <p className="text-white/80 text-xs font-medium text-center">{profile.eslogan}</p>
                  )}
                </div>

                {/* QR with logo centered */}
                <div className="flex flex-col items-center py-5 px-4 gap-3 bg-white">
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 text-center">
                    Escanea para ver el catálogo
                  </p>
                  <div className="bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                    <QRCodeSVG
                      value={storeUrl}
                      size={180}
                      level="H"
                      imageSettings={profile.logo_url ? {
                        src: profile.logo_url,
                        width: 40,
                        height: 40,
                        excavate: true,
                      } : undefined}
                    />
                  </div>
                  <p className="text-[9px] text-slate-500 font-bold text-center break-all leading-snug px-2">
                    {storeUrl}
                  </p>
                </div>

                {/* Footer */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-center">
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                    Powered by AI-Link
                  </span>
                </div>
              </div>

              {/* Copyable URL */}
              <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                <p className="flex-1 text-xs text-gray-600 dark:text-white/70 font-mono truncate">{storeUrl}</p>
                <button
                  onClick={handleCopy}
                  aria-label="Copiar link"
                  className="shrink-0 p-1.5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg transition-colors"
                >
                  <Copy className="w-4 h-4 text-gray-500 dark:text-white/60" />
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="px-6 pb-6 grid grid-cols-2 gap-3">
              <button
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-foreground hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
              >
                <Printer className="w-4 h-4" /> Imprimir
              </button>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand text-white text-xs font-black uppercase tracking-widest hover:bg-brand/90 transition-colors disabled:opacity-60"
              >
                {downloading
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Bajando...</>
                  : <><Download className="w-4 h-4" /> Descargar</>
                }
              </button>

              {/* Native share — only shows on mobile */}
              <button
                onClick={handleNativeShare}
                suppressHydrationWarning
                className="col-span-2 flex items-center justify-center gap-2 py-4 rounded-2xl bg-success/10 border border-success/20 text-xs font-black uppercase tracking-widest text-success hover:bg-success/15 transition-colors"
              >
                <Share2 className="w-4 h-4" /> Compartir por WhatsApp / Redes
              </button>

              <a
                href={storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 flex items-center justify-center gap-2 py-3 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Ver mi tienda
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
