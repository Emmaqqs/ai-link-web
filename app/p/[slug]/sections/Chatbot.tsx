import AIChatbot from "../AIChatbot";
import type { SectionCtx } from "./types";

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
