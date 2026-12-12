'use client';

import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, Polyline, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import MapStyleLayer from './MapStyleLayer';

interface Point {
  lat: number;
  lng: number;
  label?: string;
}

interface RideMapProps {
  pickup: Point | null;
  dropoff: Point | null;
  driverLocation?: Point | null;
  onMapPick?: (lat: number, lng: number) => void;
  onPickupDrag?: (lat: number, lng: number) => void;
  onDropoffDrag?: (lat: number, lng: number) => void;
}

const makePin = (color: string, text: string) =>
  L.divIcon({
    className: '',
    html: `<div style="padding:4px 8px;border-radius:9999px;background:${color};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.35);white-space:nowrap;">${text}</div>`,
    iconSize: [70, 26],
    iconAnchor: [35, 13],
  });

function MapClicker({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function FitBounds({ pickup, dropoff }: { pickup: Point | null; dropoff: Point | null }) {
  const map = useMap();
  useEffect(() => {
    if (pickup && dropoff) {
      map.fitBounds(
        [
          [pickup.lat, pickup.lng],
          [dropoff.lat, dropoff.lng],
        ],
        { padding: [60, 60], maxZoom: 15 }
      );
    } else if (pickup) {
      map.flyTo([pickup.lat, pickup.lng], 15);
    }
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, map]);
  return null;
}

export default function RideMap({
  pickup,
  dropoff,
  driverLocation,
  onMapPick,
  onPickupDrag,
  onDropoffDrag,
}: RideMapProps) {
  const [roadCoords, setRoadCoords] = useState<[number, number][] | null>(null);

  useEffect(() => {
    if (!pickup || !dropoff) {
      setRoadCoords(null);
      return;
    }
    let cancelled = false;

    const loadRoadPath = async () => {
      try {
        const res = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=geojson`,
          { signal: AbortSignal.timeout(4500) }
        );
        if (res.ok) {
          const json = (await res.json()) as {
            routes?: Array<{ geometry?: { coordinates?: Array<[number, number]> } }>;
          };
          const coords = json.routes?.[0]?.geometry?.coordinates;
          if (coords && coords.length > 1 && !cancelled) {
            setRoadCoords(coords.map(([lng, lat]) => [lat, lng]));
            return;
          }
        }
      } catch {
        // fallback below
      }
      if (!cancelled) {
        setRoadCoords([
          [pickup.lat, pickup.lng],
          [dropoff.lat, dropoff.lng],
        ]);
      }
    };

    void loadRoadPath();
    return () => {
      cancelled = true;
    };
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng]);

  const center: [number, number] = pickup
    ? [pickup.lat, pickup.lng]
    : [-3.3694, 36.6946];

  return (
    <MapContainer
      center={center}
      zoom={14}
      maxZoom={20}
      scrollWheelZoom
      className="h-full w-full z-0"
    >
      <MapStyleLayer defaultStyle="osm" />
      <MapClicker onPick={onMapPick} />
      <FitBounds pickup={pickup} dropoff={dropoff} />

      {pickup && (
        <Marker
          position={[pickup.lat, pickup.lng]}
          icon={makePin('#10b981', 'Pickup')}
          draggable={Boolean(onPickupDrag)}
          eventHandlers={{
            dragend(e) {
              const p = e.target.getLatLng();
              onPickupDrag?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
            },
          }}
        >
          <Popup>{pickup.label || 'Pickup (Drag to adjust)'}</Popup>
        </Marker>
      )}

      {dropoff && (
        <Marker
          position={[dropoff.lat, dropoff.lng]}
          icon={makePin('#ef4444', 'Dropoff')}
          draggable={Boolean(onDropoffDrag)}
          eventHandlers={{
            dragend(e) {
              const p = e.target.getLatLng();
              onDropoffDrag?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
            },
          }}
        >
          <Popup>{dropoff.label || 'Dropoff (Drag to adjust)'}</Popup>
        </Marker>
      )}

      {driverLocation && (
        <Marker
          position={[driverLocation.lat, driverLocation.lng]}
          icon={makePin('#4f46e5', 'Driver')}
        >
          <Popup>Your driver</Popup>
        </Marker>
      )}

      {roadCoords && roadCoords.length > 1 && (
        <Polyline
          positions={roadCoords}
          pathOptions={{ color: '#4f46e5', weight: 5, opacity: 0.85 }}
        />
      )}
    </MapContainer>
  );
}
