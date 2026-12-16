"use client";

import dynamic from "next/dynamic";
import type { SectionCtx } from "./types";

// Lazy-load AIChatbot to keep Framer Motion out of the initial JS bundle.
// This component is below the fold and purely interactive — SSR adds no value.
const AIChatbot = dynamic(() => import("../AIChatbot"), {
  ssr: false,
  loading: () => null,
});

export function Chatbot({ product, brandColor, businessBrainPrompt }: Pick<SectionCtx, "product" | "brandColor" | "businessBrainPrompt">) {
  return (
    <AIChatbot
      productName={product.metadata_ia?.nombre_producto || "Producto"}
      metadata={product.metadata_ia}
      brandColor={brandColor}
      businessContext={businessBrainPrompt}
    />
  );
}
