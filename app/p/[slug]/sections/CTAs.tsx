import { MessageCircle, Store, Navigation } from "lucide-react";
import BuyButton from "../BuyButton";
import type { SectionCtx } from "./types";

export function CTAs({ product, businessInfo, brandColor, isBusinessOpen, storePath, whatsappUrl }: Pick<SectionCtx, "product" | "businessInfo" | "brandColor" | "isBusinessOpen" | "storePath" | "whatsappUrl">) {
  const isService = product.tipo === 'servicio';
  return (
    <div className="flex flex-col gap-3">
      <BuyButton
        inventarioId={product.id}
        whatsappUrl={whatsappUrl}
        disabled={!isBusinessOpen}
        disabledMessage="La tienda no está disponible ahora. Intenta en día hábil de la tienda."
        isService={isService}
      />

      {!isBusinessOpen && (
        <a
          href={`${storePath}/contact`}
          className="w-full bg-foreground/5 text-foreground/80 border border-foreground/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          Enviar mensaje a la tienda
        </a>
      )}

      <a
        href={storePath}
        className="w-full bg-foreground/5 text-foreground/70 border border-foreground/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-foreground/10 hover:text-foreground transition-colors"
      >
        <Store className="w-4 h-4" />
        Ver todo de {businessInfo.nombre_negocio}
      </a>

      {businessInfo.latitude && businessInfo.longitude && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${businessInfo.latitude},${businessInfo.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-white/5 text-white/70 border border-white/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-all"
          style={{
            backgroundColor: 'var(--brand-bg)',
            borderColor: 'var(--brand-border)',
            color: brandColor
          }}
        >
          <Navigation className="w-4 h-4" />
          ¿Cómo llegar? Ubicación
        </a>
      )}
    </div>
  );
}
