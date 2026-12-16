import type { MarketplacePlatform } from "./services/inventory";

export const PLATFORM_LABELS: Record<MarketplacePlatform, string> = {
  mercado_libre: "Mercado Libre",
  amazon: "Amazon",
  shopee: "Shopee",
  otro: "Otra tienda",
};

export const PLATFORM_DOMAINS: Record<MarketplacePlatform, string[]> = {
  mercado_libre: ["mercadolibre.com", "mercadolibre.com.mx", "mercadolibre.com.ar", "mercadolibre.com.co"],
  amazon: ["amazon.com", "amazon.com.mx", "amazon.co", "amzn.to"],
  shopee: ["shopee.com", "shopee.com.mx", "shopee.com.br", "s.shopee"],
  otro: [],
};

export function validateMarketplaceUrl(platform: MarketplacePlatform, url: string): boolean {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    if (platform === "otro") return true;
    const domains = PLATFORM_DOMAINS[platform];
    return domains.some((d) => parsed.hostname.includes(d));
  } catch {
    return false;
  }
}
