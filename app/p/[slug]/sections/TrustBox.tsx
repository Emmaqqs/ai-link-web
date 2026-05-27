import { CheckCircle, ShieldCheck, Timer } from "lucide-react";
import type { SectionCtx } from "./types";

export function TrustBox({ businessInfo, brandColor, isBusinessOpen }: Pick<SectionCtx, "businessInfo" | "brandColor" | "isBusinessOpen">) {
  return (
    <div className="space-y-4 my-8 text-sm text-foreground/60 bg-foreground/5 backdrop-blur-md p-5 rounded-2xl border border-foreground/5">
      <div className="flex items-center gap-3">
        <CheckCircle className="w-5 h-5" style={{ color: brandColor }} />
        <span>Producto oficial de <strong className="text-foreground">{businessInfo.nombre_negocio}</strong></span>
      </div>
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-marketing" />
        <span>Compra segura y directa al vendedor</span>
      </div>
      {!isBusinessOpen && (
        <div className="flex items-center gap-3 text-red-300">
          <Timer className="w-5 h-5" />
          <span>Tienda cerrada ahora. Intenta en un día hábil o deja mensaje.</span>
        </div>
      )}
    </div>
  );
}
