import { ShoppingBag } from "lucide-react";
import { MercadoLibreIcon } from "./icons/MercadoLibre";
import { AmazonIcon } from "./icons/Amazon";
import { ShopeeIcon } from "./icons/Shopee";
import type { MarketplaceLink, MarketplacePlatform } from "@/lib/services/inventory";
import { PLATFORM_LABELS } from "@/lib/marketplace";

function PlatformIcon({ platform, className }: { platform: MarketplacePlatform; className?: string }) {
  switch (platform) {
    case "mercado_libre": return <MercadoLibreIcon className={className} />;
    case "amazon": return <AmazonIcon className={className} />;
    case "shopee": return <ShopeeIcon className={className} />;
    default: return <ShoppingBag className={className} />;
  }
}

interface MarketplaceLinksProps {
  links: MarketplaceLink[];
}

export function MarketplaceLinks({ links }: MarketplaceLinksProps) {
  if (!links || links.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link, i) => (
        <a
          key={i}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-foreground/10 bg-foreground/5 hover:bg-foreground/10 transition-colors text-sm font-medium text-foreground/80"
        >
          <PlatformIcon platform={link.platform} className="w-5 h-5 flex-shrink-0" />
          <span>{link.label || PLATFORM_LABELS[link.platform]}</span>
        </a>
      ))}
    </div>
  );
}
