"use client";

import { useState } from "react";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { MercadoLibreIcon } from "./icons/MercadoLibre";
import { AmazonIcon } from "./icons/Amazon";
import { ShopeeIcon } from "./icons/Shopee";
import { ShoppingBag } from "lucide-react";
import type { MarketplaceLink, MarketplacePlatform } from "@/lib/services/inventory";
import { PLATFORM_LABELS, validateMarketplaceUrl } from "@/lib/marketplace";

const PLATFORMS: MarketplacePlatform[] = ["mercado_libre", "amazon", "shopee", "otro"];

function PlatformIcon({ platform }: { platform: MarketplacePlatform }) {
  const cls = "w-4 h-4 flex-shrink-0";
  switch (platform) {
    case "mercado_libre": return <MercadoLibreIcon className={cls} />;
    case "amazon": return <AmazonIcon className={cls} />;
    case "shopee": return <ShopeeIcon className={cls} />;
    default: return <ShoppingBag className={cls} />;
  }
}

interface Props {
  value: MarketplaceLink[];
  onChange: (links: MarketplaceLink[]) => void;
}

export function MarketplaceLinksEditor({ value, onChange }: Props) {
  const [urlErrors, setUrlErrors] = useState<Record<number, string>>({});

  const addLink = () => {
    onChange([...value, { platform: "mercado_libre", url: "", label: "" }]);
  };

  const removeLink = (i: number) => {
    const next = value.filter((_, idx) => idx !== i);
    onChange(next);
    setUrlErrors((prev) => {
      const copy = { ...prev };
      delete copy[i];
      return copy;
    });
  };

  const updateLink = (i: number, field: keyof MarketplaceLink, val: string) => {
    const next = value.map((l, idx) =>
      idx === i ? { ...l, [field]: val } : l
    );
    onChange(next as MarketplaceLink[]);

    if (field === "url" || field === "platform") {
      const link = next[i];
      const valid = !link.url || validateMarketplaceUrl(link.platform, link.url);
      setUrlErrors((prev) => ({ ...prev, [i]: valid ? "" : "URL no corresponde a esta plataforma" }));
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-bold uppercase tracking-widest text-foreground/50">
        Enlaces a marketplaces externos
      </p>

      {value.length === 0 && (
        <p className="text-xs text-foreground/30 italic">Sin enlaces. Añade uno abajo.</p>
      )}

      {value.map((link, i) => (
        <div key={i} className="flex flex-col gap-1.5 bg-foreground/5 rounded-xl p-3 border border-foreground/10">
          <div className="flex gap-2 items-center">
            <select
              value={link.platform}
              onChange={(e) => updateLink(i, "platform", e.target.value)}
              className="flex-shrink-0 bg-background border border-foreground/20 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:border-brand"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
              ))}
            </select>

            <PlatformIcon platform={link.platform} />

            <button
              type="button"
              onClick={() => removeLink(i)}
              className="ml-auto text-foreground/40 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <input
            type="url"
            placeholder="https://..."
            value={link.url}
            onChange={(e) => updateLink(i, "url", e.target.value)}
            className="w-full bg-background border border-foreground/20 rounded-lg px-3 py-1.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-brand"
          />
          {urlErrors[i] && (
            <p className="text-xs text-red-400">{urlErrors[i]}</p>
          )}

          <input
            type="text"
            placeholder="Etiqueta (opcional)"
            value={link.label || ""}
            onChange={(e) => updateLink(i, "label", e.target.value)}
            className="w-full bg-background border border-foreground/20 rounded-lg px-3 py-1.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-brand"
          />
        </div>
      ))}

      {value.length < 5 && (
        <button
          type="button"
          onClick={addLink}
          className="flex items-center gap-2 text-xs font-bold text-brand hover:text-brand/80 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Añadir enlace de marketplace
        </button>
      )}
    </div>
  );
}
