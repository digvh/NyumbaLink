// src/components/map/MapStyleLayer.tsx
'use client';

import { useState } from 'react';
import OfflineCachedTileLayer from './OfflineCachedTileLayer';

export type MapStyle = 'street' | 'satellite' | 'osm';

const TILE_CONFIGS: Record<
  MapStyle,
  { url: string; attribution: string; maxZoom: number; overlayUrl?: string }
> = {
  street: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 20,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png',
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
};

export default function MapStyleLayer({
  defaultStyle = 'street',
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
      />
      {cfg.overlayUrl && (
        <OfflineCachedTileLayer
          key={`${style}-labels`}
          url={cfg.overlayUrl}
          attribution=""
          maxZoom={cfg.maxZoom}
        />
      )}

      {/* Floating Map Style Switcher */}
      <div className="leaflet-top leaflet-right" style={{ pointerEvents: 'auto' }}>
        <div className="leaflet-control m-3 flex items-center gap-1 p-1 rounded-xl bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-lg border border-gray-200/70 dark:border-white/10">
          {(
            [
              { id: 'street', label: 'Street' },
              { id: 'satellite', label: 'Satellite' },
              { id: 'osm', label: 'Roads+' },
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
