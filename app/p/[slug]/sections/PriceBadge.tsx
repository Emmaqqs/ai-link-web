import type { SectionCtx } from "./types";

export function PriceBadge({ product, isFlashSaleActive, currentPrice, brandColor }: Pick<SectionCtx, "product" | "isFlashSaleActive" | "currentPrice" | "brandColor">) {
  return (
    <div className="absolute -top-10 right-6 bg-background/90 backdrop-blur-xl p-4 rounded-3xl shadow-2xl flex flex-col items-center justify-center border border-foreground/20">
      {isFlashSaleActive && (
        <span className="text-sm font-bold text-red-400 line-through mb-1">
          ${product.precio_original}
        </span>
      )}
      <span className="text-3xl font-extrabold tracking-tighter text-foreground" style={{ borderBottom: `2px solid ${brandColor}` }}>
        ${currentPrice}
      </span>
    </div>
  );
}
