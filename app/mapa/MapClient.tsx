"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Loader2, MapPin, LocateFixed, Store } from "lucide-react";
import { toast } from "sonner";
import { BusinessSheet, type BusinessSheetData } from "./BusinessSheet";

import "leaflet/dist/leaflet.css";

const LATAM_CENTER: [number, number] = [19.4326, -99.1332];

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false, loading: () => null });

const RADIUS_OPTIONS = [5, 10, 20, 50] as const;
type RadiusKm = (typeof RADIUS_OPTIONS)[number];

export default function MapClient() {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [businesses, setBusinesses] = useState<BusinessSheetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [geoError, setGeoError] = useState(false);
  const [selected, setSelected] = useState<BusinessSheetData | null>(null);
  const [radius, setRadius] = useState<RadiusKm>(20);

  const fetchNearby = useCallback(async (lat: number, lng: number, r: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nearby-businesses?lat=${lat}&lng=${lng}&radius=${r}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBusinesses(data);
      if (data.length === 0) toast.info(`Sin negocios en ${r} km.`);
    } catch {
      toast.error("Error al cargar negocios.");
    } finally {
      setLoading(false);
    }
  }, []);

  const requestLocation = useCallback(
    (r = radius) => {
      setGeoError(false);
      setLoading(true);
      if (!("geolocation" in navigator)) {
        setGeoError(true);
        setLoading(false);
        fetchNearby(LATAM_CENTER[0], LATAM_CENTER[1], r);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setUserPos(coords);
          fetchNearby(coords[0], coords[1], r);
        },
        () => {
          setGeoError(true);
          fetchNearby(LATAM_CENTER[0], LATAM_CENTER[1], r);
        },
        { timeout: 10000 }
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fetchNearby]
  );

  useEffect(() => {
    requestLocation(20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRadiusChange = (r: RadiusKm) => {
    setRadius(r);
    const pos = userPos ?? LATAM_CENTER;
    fetchNearby(pos[0], pos[1], r);
  };

  return (
    <div className="relative flex-1 min-h-0">
      {/* Map fills parent absolutely — ensures leaflet gets a defined pixel height */}
      <div className="absolute inset-0">
        <LeafletMap
          center={userPos ?? LATAM_CENTER}
          userPos={userPos}
          businesses={businesses}
          onSelectBusiness={setSelected}
          radius={radius}
        />
      </div>

      {/* Loading overlay */}
      {loading && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-background/35 backdrop-blur-[1px] pointer-events-none"
          style={{ zIndex: 900 }}
        >
          <div className="rounded-3xl border border-foreground/10 bg-background/90 px-5 py-4 shadow-2xl flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-brand" />
            <p className="text-sm font-medium text-foreground/70">Cargando negocios…</p>
          </div>
        </div>
      )}

      {/* Geo error banner */}
      {geoError && !loading && (
        <div
          className="absolute inset-x-0 top-4 px-4 pointer-events-none"
          style={{ zIndex: 900 }}
        >
          <div className="mx-auto max-w-md rounded-3xl border border-foreground/10 bg-background/95 backdrop-blur-xl shadow-2xl p-4 pointer-events-auto">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-foreground/5 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-brand" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-black uppercase tracking-widest">Activa tu ubicación</h2>
                <p className="text-xs leading-relaxed text-foreground/55 mt-1">
                  Comparte tu ubicación para ver negocios más cercanos a ti.
                </p>
                <button
                  onClick={() => requestLocation(radius)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-xs font-black uppercase tracking-widest text-black shadow-lg shadow-brand/20 active:scale-95 transition-transform"
                >
                  <LocateFixed className="w-4 h-4" />
                  Reintentar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom controls bar */}
      {!loading && (
        <div
          className="absolute inset-x-0 bottom-3 px-3 flex items-center justify-between gap-2"
          style={{ zIndex: 800 }}
        >
          {/* Business count */}
          <div className="flex items-center gap-1.5 rounded-full border border-foreground/10 bg-background/95 backdrop-blur-xl px-3 py-2 shadow-lg">
            <Store className="w-3.5 h-3.5 text-brand flex-shrink-0" />
            <span className="text-sm font-black text-foreground tabular-nums">{businesses.length}</span>
            <span className="text-xs text-foreground/50 font-medium hidden xs:inline">
              negocio{businesses.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Radius selector */}
          <div className="flex items-center rounded-full border border-foreground/10 bg-background/95 backdrop-blur-xl p-1 shadow-lg gap-0.5">
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                onClick={() => handleRadiusChange(r)}
                className={`px-2.5 py-1.5 rounded-full text-xs font-black transition-all ${
                  radius === r
                    ? "bg-brand text-black shadow-sm"
                    : "text-foreground/50 hover:text-foreground"
                }`}
              >
                {r}km
              </button>
            ))}
          </div>

          {/* Locate me */}
          <button
            onClick={() => requestLocation(radius)}
            className="w-10 h-10 rounded-full border border-foreground/10 bg-background/95 backdrop-blur-xl shadow-lg flex items-center justify-center text-foreground/60 hover:text-brand active:scale-90 transition-all"
            title="Centrar en mi ubicación"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      )}

      <BusinessSheet business={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
