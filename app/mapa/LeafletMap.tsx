"use client";

import { MapContainer, TileLayer, Marker, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { type BusinessSheetData } from "./BusinessSheet";

// Fix default icon paths broken by webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function userIcon() {
  return L.divIcon({
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#3B82F6;border:3px solid white;box-shadow:0 0 0 3px rgba(59,130,246,0.4)"></div>`,
    className: "",
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function businessIcon(color: string) {
  return L.divIcon({
    html: `<div style="width:36px;height:36px;border-radius:12px;background:${color};border:3px solid white;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px">🏪</div>`,
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function FlyToUser({ pos }: { pos: [number, number] }) {
  const map = useMap();
  map.setView(pos, 14, { animate: false });
  return null;
}

interface Props {
  center: [number, number];
  userPos: [number, number] | null;
  businesses: BusinessSheetData[];
  onSelectBusiness: (b: BusinessSheetData) => void;
  radius: number;
}

export default function LeafletMap({ center, userPos, businesses, onSelectBusiness, radius }: Props) {
  return (
    <MapContainer
      center={center}
      zoom={14}
      style={{ height: "100%", width: "100%" }}
      zoomControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      {userPos && <FlyToUser pos={userPos} />}

      {userPos && <Marker position={userPos} icon={userIcon()} />}

      {userPos && (
        <Circle
          center={userPos}
          radius={radius * 1000}
          pathOptions={{
            color: "#FF4D00",
            fillColor: "#FF4D00",
            fillOpacity: 0.04,
            weight: 1.5,
            dashArray: "8 4",
          }}
        />
      )}

      {businesses.map(
        (b) =>
          b.latitude != null &&
          b.longitude != null && (
            <Marker
              key={b.id}
              position={[b.latitude, b.longitude]}
              icon={businessIcon(b.color_marca || "#FF4D00")}
              eventHandlers={{ click: () => onSelectBusiness(b) }}
            />
          )
      )}
    </MapContainer>
  );
}
