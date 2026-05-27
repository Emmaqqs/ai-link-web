import type { SectionCtx } from "./types";
import type { MarketplaceLink } from "@/lib/services/inventory";
import { MarketplaceLinks } from "@/components/MarketplaceLinks";

export function Marketplaces({ product }: Pick<SectionCtx, "product">) {
  const links: MarketplaceLink[] = product.marketplace_links ?? [];
  if (links.length === 0) return null;
  return (
    <div className="my-4">
      <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-3">También disponible en</p>
      <MarketplaceLinks links={links} />
    </div>
  );
}
