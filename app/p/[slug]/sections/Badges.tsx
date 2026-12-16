import { Sparkles } from "lucide-react";
import FlashSaleCountdown from "../FlashSaleCountdown";
import type { SectionCtx } from "./types";

export function Badges({ product, isFlashSaleActive, brandColor }: Pick<SectionCtx, "product" | "isFlashSaleActive" | "brandColor">) {
  return (
    <div className="flex flex-col gap-3 mb-6">
      <div
        className="flex items-center gap-2 px-3 py-1.5 rounded-full w-fit border"
        style={{
          backgroundColor: 'var(--brand-bg)',
          borderColor: 'var(--brand-border)',
          color: brandColor
        }}
      >
        <Sparkles className="w-4 h-4" />
        <span className="text-xs font-bold tracking-widest uppercase">Verificado con IA</span>
      </div>
      {isFlashSaleActive && (
        <FlashSaleCountdown
          expiresAt={product.metadata_ia.flash_sale_expires_at}
          discountPercent={product.metadata_ia.flash_sale_discount}
        />
      )}
    </div>
  );
}
