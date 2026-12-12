// src/components/map/MapStyleLayer.tsx
'use client';

import { useState } from 'react';
import OfflineCachedTileLayer from './OfflineCachedTileLayer';

export type MapStyle = 'street' | 'satellite' | 'osm';

const TILE_CONFIGS: Record<
  MapStyle,
  {
    url: string;
    attribution: string;
    maxZoom: number;
    maxNativeZoom: number;
    overlayUrl?: string;
  }
> = {
  street: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ',
    maxZoom: 20,
    maxNativeZoom: 18,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 20,
    maxNativeZoom: 18,
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 20,
    maxNativeZoom: 19,
  },
};

export default function MapStyleLayer({
  defaultStyle = 'osm',
}: {
  defaultStyle?: MapStyle;
}) {
  const [style, setStyle] = useState<MapStyle>(defaultStyle);
  const cfg = TILE_CONFIGS[style];

  return (
    <>
      <OfflineCachedTileLayer
        key={style}
        url={cfg.url}
        attribution={cfg.attribution}
        maxZoom={cfg.maxZoom}
        maxNativeZoom={cfg.maxNativeZoom}
      />
      {cfg.overlayUrl && (
        <OfflineCachedTileLayer
          key={`${style}-labels`}
          url={cfg.overlayUrl}
          attribution=""
          maxZoom={cfg.maxZoom}
          maxNativeZoom={cfg.maxNativeZoom}
        />
      )}

      {/* Floating Map Style Switcher (bottom-right so it never overlaps the navbar) */}
      <div className="leaflet-bottom leaflet-right" style={{ pointerEvents: 'auto' }}>
        <div className="leaflet-control mb-6 mr-3 flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-xl border border-gray-200/70 dark:border-white/10">
          {(
            [
              { id: 'osm', label: 'Map + Places' },
              { id: 'street', label: 'Street' },
              { id: 'satellite', label: 'Satellite' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStyle(item.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                style === item.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
