"use client";

import React, { useState, useEffect, useCallback, useRef, useImperativeHandle, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, X, Sparkles } from "lucide-react";

interface TourStep {
  targetId: string;
  title: string;
  content: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: "step-upload",
    title: "📸 Sube tu Producto",
    content: "Haz clic aquí para subir una foto de tu producto. No importa si el fondo no es perfecto, ¡la IA lo mejora!",
  },
  {
    targetId: "step-details",
    title: "💰 Ponle Precio",
    content: "Escribe el nombre y el precio. Esto aparecerá en la página web que se genera automáticamente.",
  },
  {
    targetId: "step-generate",
    title: "🪄 Crea tu Anuncio",
    content: "Haz clic en este botón y en segundos tendrás tu anuncio profesional, descripción y página web.",
  },
  {
    targetId: "step-result",
    title: "🚀 ¡Listo para Vender!",
    content: "Aquí verás tu resultado: imagen de anuncio, link de producto y código QR. ¡Compártelo en WhatsApp!",
  },
];

export interface GuidedTourRef {
  startTour: () => void;
}

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TooltipPos {
  top: number;
  left: number;
}

export const GuidedTour = forwardRef<GuidedTourRef>(function GuidedTour(_, ref) {
  const [currentStep, setCurrentStep] = useState(-1);
  const [isActive, setIsActive] = useState(false);
  const [highlight, setHighlight] = useState<HighlightRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<TooltipPos>({ top: 0, left: 0 });
  const rafRef = useRef<number | null>(null);

  // Expose startTour to parent via ref
  const startTour = useCallback(() => {
    setCurrentStep(0);
    setIsActive(true);
  }, []);

  useImperativeHandle(ref, () => ({ startTour }), [startTour]);

  // Auto-start for first-time users
  useEffect(() => {
    const hasSeenTour = localStorage.getItem("ailink_tour_done");
    if (!hasSeenTour) {
      const timer = setTimeout(() => startTour(), 1500);
      return () => clearTimeout(timer);
    }
  }, [startTour]);

  // Position calculation — runs on step change, scroll, and resize
  const updatePositions = useCallback(() => {
    if (currentStep < 0 || currentStep >= TOUR_STEPS.length) return;

    const el = document.getElementById(TOUR_STEPS[currentStep].targetId);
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

    // Calculate tooltip position — always try below, then above, then center
    const tooltipW = 320;
    const tooltipH = 220;
    const gap = 16;
    let tTop: number;
    let tLeft: number;

    // Horizontal: center under element, clamp to viewport
    tLeft = h.left + h.width / 2 - tooltipW / 2;
    tLeft = Math.max(16, Math.min(tLeft, window.innerWidth - tooltipW - 16));

    // Vertical: prefer below
    if (h.top + h.height + gap + tooltipH < window.innerHeight) {
      tTop = h.top + h.height + gap;
    } else if (h.top - gap - tooltipH > 0) {
      // Try above
      tTop = h.top - gap - tooltipH;
    } else {
      // Fallback: center on screen
      tTop = window.innerHeight / 2 - tooltipH / 2;
    }

    setTooltipPos({ top: tTop, left: tLeft });
  }, [currentStep]);

  // Scroll element into view when step changes
  useEffect(() => {
    if (currentStep < 0 || !isActive) return;

    const el = document.getElementById(TOUR_STEPS[currentStep].targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      // Wait for scroll to finish then update positions
      const timer = setTimeout(() => updatePositions(), 400);
      return () => clearTimeout(timer);
    }
  }, [currentStep, isActive, updatePositions]);

  // Listen to scroll/resize with requestAnimationFrame for smooth updates
  useEffect(() => {
    if (!isActive) return;

    const handleUpdate = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updatePositions);
    };

    // Find the scrollable container (main element)
    const scrollContainer = document.querySelector("main");
    
    window.addEventListener("resize", handleUpdate);
    window.addEventListener("scroll", handleUpdate, true); // capture phase
    scrollContainer?.addEventListener("scroll", handleUpdate);

    return () => {
      window.removeEventListener("resize", handleUpdate);
      window.removeEventListener("scroll", handleUpdate, true);
      scrollContainer?.removeEventListener("scroll", handleUpdate);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, updatePositions]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      finishTour();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const finishTour = () => {
    setIsActive(false);
    setHighlight(null);
    setCurrentStep(-1);
    localStorage.setItem("ailink_tour_done", "true");
  };

  if (!isActive || currentStep < 0 || !highlight) return null;

  const step = TOUR_STEPS[currentStep];

  // Box-shadow spotlight: a massive shadow that covers the viewport with a transparent "hole"
  const spotlightShadow = `0 0 0 9999px rgba(0,0,0,0.75), 0 0 40px 4px rgba(255,77,0,0.3)`;

  return (
    <div className="fixed inset-0 z-[9999]">
      {/* Clickable backdrop to dismiss */}
      <div 
        className="absolute inset-0" 
        onClick={finishTour}
        style={{ cursor: "pointer" }}
      />

      {/* Spotlight highlight — uses box-shadow to darken everything except the target */}
      <motion.div
        key={`spotlight-${currentStep}`}
        className="absolute rounded-2xl pointer-events-none"
        initial={false}
        animate={{
          top: highlight.top,
          left: highlight.left,
          width: highlight.width,
          height: highlight.height,
        }}
        transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
        style={{
          boxShadow: spotlightShadow,
          border: "2px solid rgba(255,77,0,0.6)",
        }}
      />

      {/* Tooltip Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`tooltip-${currentStep}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25 }}
          className="absolute z-[10000]"
          style={{
            top: tooltipPos.top,
            left: tooltipPos.left,
            width: 320,
          }}
        >
          <div className="bg-[#111] border border-white/10 rounded-2xl p-5 shadow-2xl relative">
            {/* Close button */}
            <button 
              onClick={finishTour} 
              className="absolute top-3 right-3 p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-white/40" />
            </button>

            {/* Progress dots */}
            <div className="flex items-center gap-2 mb-4">
              {TOUR_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentStep
                      ? "w-6 bg-brand"
                      : i < currentStep
                      ? "w-3 bg-brand/40"
                      : "w-3 bg-white/10"
                  }`}
                />
              ))}
              <span className="text-[10px] text-white/30 font-bold ml-auto">
                {currentStep + 1}/{TOUR_STEPS.length}
              </span>
            </div>

            {/* Content */}
            <h3 className="text-lg font-bold text-white mb-1.5">{step.title}</h3>
            <p className="text-white/50 text-sm leading-relaxed mb-5">{step.content}</p>

            {/* Actions */}
            <div className="flex items-center justify-between">
              <button
                onClick={finishTour}
                className="text-xs text-white/30 hover:text-white/60 transition-colors font-medium"
              >
                Saltar tour
              </button>
              <div className="flex items-center gap-2">
                {currentStep > 0 && (
                  <button
                    onClick={handlePrev}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-white/60 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={handleNext}
                  className="bg-brand text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition-all"
                >
                  {currentStep === TOUR_STEPS.length - 1 ? "¡Entendido!" : "Siguiente"}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
});
