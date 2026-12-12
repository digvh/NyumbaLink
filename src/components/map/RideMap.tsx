'use client';

import { useEffect } from 'react';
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
      onPick?.(e.latlng.lat, e.latlng.lng);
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
      map.flyTo([pickup.lat, pickup.lng], 14);
    }
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, map]);
  return null;
}

export default function RideMap({
  pickup,
  dropoff,
  driverLocation,
  onMapPick,
}: RideMapProps) {
  const center: [number, number] = pickup
    ? [pickup.lat, pickup.lng]
    : [-3.3869, 36.683]; // Arusha pilot default

  return (
    <MapContainer
      center={center}
      zoom={13}
      maxZoom={20}
      scrollWheelZoom
      className="h-full w-full z-0"
    >
      <MapStyleLayer defaultStyle="street" />
      <MapClicker onPick={onMapPick} />
      <FitBounds pickup={pickup} dropoff={dropoff} />

      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]} icon={makePin('#10b981', 'Pickup')}>
          <Popup>{pickup.label || 'Pickup'}</Popup>
        </Marker>
      )}

      {dropoff && (
        <Marker position={[dropoff.lat, dropoff.lng]} icon={makePin('#ef4444', 'Dropoff')}>
          <Popup>{dropoff.label || 'Dropoff'}</Popup>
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

      {pickup && dropoff && (
        <Polyline
          positions={[
            [pickup.lat, pickup.lng],
            [dropoff.lat, dropoff.lng],
          ]}
          pathOptions={{ color: '#4f46e5', weight: 4, dashArray: '8 6' }}
        />
      )}
    </MapContainer>
  );
}
