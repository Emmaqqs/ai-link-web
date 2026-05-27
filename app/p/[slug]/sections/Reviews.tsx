import ProductOpinions from "../ProductOpinions";
import type { SectionCtx } from "./types";

export function Reviews({ product, brandColor }: Pick<SectionCtx, "product" | "brandColor">) {
  return (
    <ProductOpinions
      negocioId={product.negocio_id}
      inventarioId={product.id}
      brandColor={brandColor}
    />
  );
}
