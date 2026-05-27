"use client";

import { MapPin, Store, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

function getContrastText(hex?: string) {
  const value = (hex || "#FF4D00").replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.45 ? "#0A0A0A" : "#FFFFFF";
}

export interface BusinessSheetData {
  id: string;
  nombre_negocio: string;
  store_username?: string;
  logo_url?: string;
  color_marca?: string;
  ubicacion?: string;
  latitude?: number;
  longitude?: number;
  distance_km: number;
}

interface Props {
  business: BusinessSheetData | null;
  onClose: () => void;
}

export function BusinessSheet({ business, onClose }: Props) {
  if (!business) return null;

  const storeHref = `/store/${business.store_username || business.id}`;
  const brandColor = business.color_marca || "#FF4D00";
  const brandText = getContrastText(brandColor);

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[1000] bg-background border-t border-foreground/10 rounded-t-3xl shadow-2xl"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 16px)' }}
    >
      <div className="px-5 pt-5 pb-4">
        {/* Handle */}
        <div className="mx-auto w-10 h-1 rounded-full bg-foreground/20 mb-5" />

        <div className="flex items-start gap-4">
          {business.logo_url ? (
            <div className="relative w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 border border-foreground/10">
              <Image src={business.logo_url} alt={business.nombre_negocio} fill className="object-cover" sizes="56px" />
            </div>
          ) : (
            <div
              className="w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center font-black text-xl"
              style={{ backgroundColor: brandColor, color: brandText }}
            >
              {business.nombre_negocio[0]?.toUpperCase()}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h2 className="font-black text-lg text-foreground truncate">{business.nombre_negocio}</h2>
            {business.ubicacion && (
              <p className="text-sm text-foreground/50 flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3 h-3 flex-shrink-0" />
                {business.ubicacion}
              </p>
            )}
            <p className="text-xs text-foreground/40 mt-1 font-medium">
              {business.distance_km < 1
                ? `${Math.round(business.distance_km * 1000)} m de distancia`
                : `${business.distance_km.toFixed(1)} km de distancia`}
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-foreground/40 hover:text-foreground transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <Link
          href={storeHref}
          className="mt-4 w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-sm"
          style={{ backgroundColor: brandColor, color: brandText }}
        >
          <Store className="w-4 h-4" />
          Ver tienda
        </Link>
      </div>
    </div>
  );
}
