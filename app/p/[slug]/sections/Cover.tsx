import Image from "next/image";
import FlashSaleCountdown from "../FlashSaleCountdown";
import type { SectionCtx } from "./types";

export function Cover({ product, isFlashSaleActive }: Pick<SectionCtx, "product" | "isFlashSaleActive">) {
  return (
    <div className={`w-full aspect-[4/5] relative bg-background ${isFlashSaleActive ? 'border-b-4 border-red-500' : 'border-b border-foreground/10'}`}>
      {isFlashSaleActive && (
        <div className="absolute top-4 left-4 z-10 bg-red-600 text-white font-black text-3xl px-4 py-2 rounded-xl shadow-2xl transform -rotate-2">
          HOY -{product.metadata_ia.flash_sale_discount}%
        </div>
      )}
      <Image
        src={product.asset_renderizado_url}
        alt={product.metadata_ia?.nombre_producto ? `Foto de ${product.metadata_ia.nombre_producto}` : "Imagen del producto"}
        fill
        className="object-cover"
        sizes="(max-width: 768px) 100vw, 448px"
        priority
        fetchPriority="high"
      />
    </div>
  );
}
