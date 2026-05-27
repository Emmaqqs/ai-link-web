import type { SectionCtx } from "./types";

export function Title({ product }: Pick<SectionCtx, "product">) {
  if (!product.metadata_ia?.nombre_producto) return null;
  return (
    <h2 className="text-xl font-bold text-foreground mb-2">
      {product.metadata_ia.nombre_producto}
    </h2>
  );
}
