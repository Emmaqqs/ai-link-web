"use client";

import React, {
  useState, useEffect, useCallback, useRef,
  useImperativeHandle, forwardRef,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, X } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TourStep {
  targetId: string;
  title: string;
  content: string;
}

export interface GuidedTourRef {
  startTour: () => void;
}

interface HighlightRect {
  top: number; left: number; width: number; height: number;
}

interface Props {
  /** Steps to show. Required. */
  steps: TourStep[];
  /** localStorage key — if already set, won't auto-start */
  storageKey?: string;
  /** Delay in ms before auto-starting (only if not already seen). Default 1500. */
  autoStartDelay?: number;
}

// ─── Shared Spotlight Steps ───────────────────────────────────────────────────

/** Tour for the sidebar navigation */
export const SIDEBAR_TOUR_STEPS: TourStep[] = [
  {
    targetId: "tour-crear",
    title: "🎨 Crear Producto",
    content: "El corazón de AI-Link. Sube una foto y en segundos tendrás tu anuncio, descripción y página web lista para vender.",
  },
  {
    targetId: "tour-inventario",
    title: "📦 Mis Productos",
    content: "Aquí vive todo tu catálogo. Puedes editar precios, revisar tus landing pages y copiar el link para compartirlo.",
  },
  {
    targetId: "tour-bulk",
    title: "📤 Subir Varios",
    content: "¿Tienes muchos productos? Súbelos todos de una sola vez con nuestra herramienta de carga masiva.",
  },
  {
    targetId: "tour-marketing",
    title: "📣 Marketing IA",
    content: "Analiza tu zona, diagnostica ventas, genera insights y convierte tu calendario en acciones de contenido para redes.",
  },
  {
    targetId: "tour-planner",
    title: "🗓️ Planificador",
    content: "Planifica tus publicaciones semanales. Mantén tu negocio activo sin tener que improvisar cada día.",
  },
  {
    targetId: "tour-videos",
    title: "🎥 Crear Videos",
    content: "Transforma tus fotos en videos llamativos para Instagram, TikTok y WhatsApp con un solo clic.",
  },
  {
    targetId: "tour-ventas",
    title: "📈 Mis Ventas",
    content: "Mira cuántas personas ven tus productos, hacen clic y te contactan. Tu panel de métricas en tiempo real.",
  },
  {
    targetId: "tour-leads",
    title: "👥 Clientes",
    content: "Todos los contactos que han llegado a través de tus productos. ¡Tu lista de clientes interesados!",
  },
  {
    targetId: "tour-opiniones",
    title: "⭐ Opiniones",
    content: "Revisa reseñas, responde a clientes y usa la prueba social para mejorar la confianza de tus productos.",
  },
  {
    targetId: "tour-settings",
    title: "⚙️ Ajustes",
    content: "Configura el nombre de tu negocio, logo, número de WhatsApp y todo lo que aparecerá en tus páginas.",
  },
];

/** Tour for the Create Product dashboard */
export const CREATE_TOUR_STEPS: TourStep[] = [
  {
    targetId: "step-upload",
    title: "📸 Paso 1 — Sube tu Foto",
    content: "Haz clic aquí o arrastra una imagen. No importa si el fondo no es perfecto, ¡la IA lo mejora automáticamente!",
  },
  {
    targetId: "step-details",
    title: "💰 Paso 2 — Ponle Precio",
    content: "Escribe el nombre y el precio del producto. Esto aparecerá en la página web que se genera para ti.",
  },
  {
    targetId: "step-generate",
    title: "🪄 Paso 3 — Haz la Magia",
    content: "Haz clic aquí y en segundos tendrás: anuncio profesional, descripción persuasiva y landing page lista.",
  },
  {
    targetId: "step-result",
    title: "🚀 Paso 4 — ¡Listo para Vender!",
    content: "Aquí aparecerá tu resultado: imagen de anuncio, link de producto y código QR. Compártelo por WhatsApp.",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export const GuidedTour = forwardRef<GuidedTourRef, Props>(
  function GuidedTour({ steps, storageKey, autoStartDelay = 1500 }, ref) {
    const [currentStep, setCurrentStep] = useState(-1);
    const [isActive, setIsActive] = useState(false);
    const [highlight, setHighlight] = useState<HighlightRect | null>(null);
    const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
    const rafRef = useRef<number | null>(null);

    const startTour = useCallback(() => {
      setCurrentStep(0);
      setIsActive(true);
    }, []);

    useImperativeHandle(ref, () => ({ startTour }), [startTour]);

    // Auto-start once
    useEffect(() => {
      if (!storageKey) return;
      if (!localStorage.getItem(storageKey)) {
        const t = setTimeout(startTour, autoStartDelay);
        return () => clearTimeout(t);
      }
    }, [storageKey, autoStartDelay, startTour]);

    // Position recalculation
    const updatePositions = useCallback(() => {
      if (currentStep < 0 || currentStep >= steps.length) return;
      const el = document.getElementById(steps[currentStep].targetId);
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const pad = 12;
      const h: HighlightRect = {
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      };
      setHighlight(h);

      const TW = 300;
      const TH = 200;
      const gap = 14;

      let tLeft = h.left + h.width / 2 - TW / 2;
      tLeft = Math.max(12, Math.min(tLeft, window.innerWidth - TW - 12));

      let tTop: number;
      if (h.top + h.height + gap + TH < window.innerHeight) {
        tTop = h.top + h.height + gap;
      } else if (h.top - gap - TH > 0) {
        tTop = h.top - gap - TH;
      } else {
        tTop = window.innerHeight / 2 - TH / 2;
      }

      setTooltipPos({ top: tTop, left: tLeft });
    }, [currentStep, steps]);

    // Scroll + update when step changes
    useEffect(() => {
      if (currentStep < 0 || !isActive) return;
      const el = document.getElementById(steps[currentStep]?.targetId ?? "");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const t = setTimeout(updatePositions, 350);
        return () => clearTimeout(t);
      }
    }, [currentStep, isActive, steps, updatePositions]);

    // Listen to scroll/resize
    useEffect(() => {
      if (!isActive) return;
      const handle = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(updatePositions);
      };
      const main = document.querySelector("main");
      window.addEventListener("resize", handle);
      window.addEventListener("scroll", handle, true);
      main?.addEventListener("scroll", handle);
      return () => {
        window.removeEventListener("resize", handle);
        window.removeEventListener("scroll", handle, true);
        main?.removeEventListener("scroll", handle);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }, [isActive, updatePositions]);

    const next = () => {
      if (currentStep < steps.length - 1) setCurrentStep(s => s + 1);
      else finish();
    };
    const prev = () => { if (currentStep > 0) setCurrentStep(s => s - 1); };
    const finish = () => {
      setIsActive(false);
      setHighlight(null);
      setCurrentStep(-1);
      if (storageKey) localStorage.setItem(storageKey, "true");
    };

    if (!isActive || currentStep < 0 || !highlight) return null;

    const step = steps[currentStep];

    return (
      <div className="fixed inset-0 z-[9999]">
        {/* Dismissible backdrop */}
        <div className="absolute inset-0 cursor-pointer" onClick={finish} />

        {/* Spotlight */}
        <motion.div
          className="absolute rounded-2xl pointer-events-none"
          initial={false}
          animate={{
            top: highlight.top,
            left: highlight.left,
            width: highlight.width,
            height: highlight.height,
          }}
          transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
          style={{
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.78), 0 0 0 2px rgba(255,90,0,0.7), 0 0 40px 8px rgba(255,90,0,0.25)",
          }}
        />

        {/* Tooltip */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`tip-${currentStep}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute z-[10000] pointer-events-auto"
            style={{ top: tooltipPos.top, left: tooltipPos.left, width: 300 }}
          >
            <div className="relative bg-[#0f0f0f] border border-white/[0.08] rounded-2xl p-5 shadow-[0_8px_40px_rgba(0,0,0,0.6)]">
              {/* close */}
              <button
                onClick={finish}
                className="absolute top-3 right-3 p-1 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-3.5 h-3.5 text-white/30" />
              </button>

              {/* progress */}
              <div className="flex items-center gap-1.5 mb-4">
                {steps.map((_, i) => (
                  <div
                    key={i}
                    style={{ transition: "all 0.3s" }}
                    className={`h-1 rounded-full ${
                      i === currentStep
                        ? "w-5 bg-brand"
                        : i < currentStep
                        ? "w-2.5 bg-brand/35"
                        : "w-2.5 bg-white/10"
                    }`}
                  />
                ))}
                <span className="ml-auto text-[10px] text-white/25 font-semibold tabular-nums">
                  {currentStep + 1}/{steps.length}
                </span>
              </div>

              <h3 className="text-base font-bold text-white mb-1">{step.title}</h3>
              <p className="text-white/45 text-sm leading-relaxed mb-4">{step.content}</p>

              <div className="flex items-center justify-between">
                <button
                  onClick={finish}
                  className="text-[11px] text-white/25 hover:text-white/50 transition-colors"
                >
                  Saltar
                </button>
                <div className="flex gap-1.5">
                  {currentStep > 0 && (
                    <button
                      onClick={prev}
                      className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={next}
                    className="px-4 py-1.5 rounded-xl bg-brand text-black text-sm font-bold flex items-center gap-1 hover:brightness-110 active:scale-95 transition-all"
                  >
                    {currentStep === steps.length - 1 ? "¡Listo!" : "Siguiente"}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }
);
