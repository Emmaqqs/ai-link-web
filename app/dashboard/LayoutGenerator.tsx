"use client";

import { useState, useEffect } from "react";
import { Sparkles, Loader2, Check, AlertCircle } from "lucide-react";
import type { LayoutConfig } from "@/lib/services/inventory";

const RUBROS = [
  { value: "comida", label: "🍔 Comida y Bebidas" },
  { value: "ropa", label: "👗 Ropa y Moda" },
  { value: "belleza", label: "💄 Belleza y Cuidado" },
  { value: "artesania", label: "🎨 Artesanía" },
  { value: "servicios", label: "⚙️ Servicios" },
  { value: "tecnologia", label: "💻 Tecnología" },
  { value: "salud", label: "🌿 Salud y Bienestar" },
  { value: "hogar", label: "🏠 Hogar y Decoración" },
  { value: "otro", label: "📦 Otro" },
];

interface Props {
  currentRubro?: string;
  productName?: string;
  copy?: string;
  brandColor?: string;
  contexto_ia?: string;
  initialLayout?: LayoutConfig | null;
  onApplyToProduct?: (layout: LayoutConfig) => void;
  onSaveAsDefault?: (rubro: string, layout: LayoutConfig) => Promise<void>;
  compact?: boolean;
}

export function LayoutGenerator({
  currentRubro,
  productName,
  copy,
  brandColor,
  contexto_ia,
  initialLayout,
  onApplyToProduct,
  onSaveAsDefault,
  compact,
}: Props) {
  const [rubro, setRubro] = useState(currentRubro || "otro");
  const [loading, setLoading] = useState(false);
  const [layout, setLayout] = useState<LayoutConfig | null>(initialLayout ?? null);
  const [savedDefault, setSavedDefault] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (initialLayout) setLayout(initialLayout);
  }, [initialLayout]);

  const generate = async () => {
    setLoading(true);
    setLayout(null);
    try {
      const res = await fetch("/api/generate-layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rubro, productName, copy, brandColor, contexto_ia }),
      });
      if (!res.ok) throw new Error("Error al generar layout");
      const data = await res.json();
      setLayout(data);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDefault = async () => {
    if (!layout || !onSaveAsDefault) return;
    setSaveError(null);
    try {
      await onSaveAsDefault(rubro, layout);
      setSavedDefault(true);
      setTimeout(() => setSavedDefault(false), 3000);
    } catch (e: any) {
      setSaveError(e?.message || "Error desconocido al guardar");
    }
  };

  return (
    <div className={`space-y-3 ${compact ? "" : "bg-foreground/5 rounded-2xl p-4 border border-foreground/10"}`}>
      <p className="text-xs font-bold uppercase tracking-widest text-foreground/50">
        Layout con IA por rubro
      </p>

      <div className="flex gap-2 flex-wrap">
        <div className="select-shell flex-1 min-w-0 overflow-hidden rounded-xl">
          <select
            value={rubro}
            onChange={(e) => setRubro(e.target.value)}
            className="select-control rounded-xl"
          >
            {RUBROS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-brand text-white rounded-xl text-sm font-bold hover:bg-brand/90 transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Generar
        </button>
      </div>

      {layout && (
        <div className="space-y-3">
          <div className="bg-background rounded-xl p-3 border border-foreground/10 text-xs space-y-1">
            <p className="font-bold text-foreground/70">Orden de secciones:</p>
            <p className="text-foreground/50">{layout.sections.join(" → ")}</p>
            <div className="flex gap-3 pt-1">
              {layout.accent && (
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 rounded-full border border-foreground/20" style={{ backgroundColor: layout.accent }} />
                  <span className="text-foreground/50">Acento: {layout.accent}</span>
                </span>
              )}
              <span className="text-foreground/50">Énfasis: {layout.emphasis}</span>
            </div>
          </div>

          {saveError && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/25 rounded-xl text-xs text-red-400 font-bold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {saveError}
            </div>
          )}

          <div className="flex gap-2 flex-wrap">
            {onApplyToProduct && (
              <button
                type="button"
                onClick={() => onApplyToProduct(layout)}
                className="flex-1 px-3 py-2 bg-foreground/10 text-foreground text-xs font-bold rounded-xl hover:bg-foreground/15 transition-colors"
              >
                Aplicar a este producto
              </button>
            )}
            {onSaveAsDefault && (
              <button
                type="button"
                onClick={handleSaveDefault}
                disabled={savedDefault}
                className="flex-1 px-3 py-2 bg-green-500/20 text-green-400 text-xs font-bold rounded-xl hover:bg-green-500/30 transition-colors flex items-center justify-center gap-1"
              >
                {savedDefault ? <><Check className="w-3 h-3" /> Guardado</> : "Default del negocio"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
