// src/components/map/LocationPickerMap.tsx
'use client';

import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import MapStyleLayer from './MapStyleLayer';
import 'leaflet/dist/leaflet.css';

interface LocationPickerMapProps {
  latitude?: number;
  longitude?: number;
  onSelect: (lat: number, lng: number) => void;
}

const ARUSHA_DEFAULT: [number, number] = [-3.3869, 36.683];

function createPinIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:linear-gradient(135deg,#6366f1,#a855f7);border:3px solid #ffffff;box-shadow:0 4px 14px rgba(79,70,229,0.55);display:flex;align-items:center;justify-content:center;">
      <span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></span>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function Recenter({ lat, lng }: { lat?: number; lng?: number }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    }
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onSelect,
}: LocationPickerMapProps) {
  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  const center: [number, number] = hasCoords
    ? [latitude as number, longitude as number]
    : ARUSHA_DEFAULT;

  const pinIcon = useMemo(() => createPinIcon(), []);

  return (
    <div className="relative h-72 w-full rounded-2xl overflow-hidden border border-white/30 dark:border-white/10 shadow-inner">
      <MapContainer
        center={center}
        zoom={hasCoords ? 15 : 12}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
      >
        <MapStyleLayer defaultStyle="street" />
        <Recenter lat={latitude} lng={longitude} />
        <ClickHandler onSelect={onSelect} />
        {hasCoords && (
          <Marker
            position={center}
            icon={pinIcon}
            draggable
            eventHandlers={{
              dragend(e) {
                const pos = e.target.getLatLng();
                onSelect(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
              },
            }}
          />
        )}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-2 left-2 z-[400] px-2.5 py-1 rounded-lg bg-black/70 text-[11px] text-white backdrop-blur-sm">
        Tap anywhere on the map or drag the pin (switch to Satellite to see roofs/land)
      </div>
    </div>
  );
}
