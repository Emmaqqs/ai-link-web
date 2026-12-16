"use client";

import dynamic from "next/dynamic";
import type { SectionCtx } from "./types";

// Lazy-load ProductOpinions — it's below the fold and fetches data client-side.
// Skeleton keeps layout stable while JS loads (prevents CLS).
const ProductOpinions = dynamic(() => import("../ProductOpinions"), {
  ssr: false,
  loading: () => (
    <section className="border-t border-gray-200 dark:border-white/10 p-6 space-y-4 animate-pulse">
      <div className="h-5 w-52 bg-gray-200 dark:bg-white/10 rounded-xl" />
      <div className="h-3 w-36 bg-gray-100 dark:bg-white/5 rounded-xl" />
      <div className="grid md:grid-cols-2 gap-5">
        <div className="h-28 bg-gray-100 dark:bg-white/5 rounded-2xl" />
        <div className="h-28 bg-gray-100 dark:bg-white/5 rounded-2xl" />
      </div>
    </section>
  ),
});

export function Reviews({ product, brandColor }: Pick<SectionCtx, "product" | "brandColor">) {
  return (
    <ProductOpinions
      negocioId={product.negocio_id}
      inventarioId={product.id}
      brandColor={brandColor}
    />
  );
}
