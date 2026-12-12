// src/components/map/PropertyMap.tsx
'use client';

import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import MapStyleLayer from './MapStyleLayer';
import 'leaflet/dist/leaflet.css';
import type { Listing } from '@/types/listing';
import { formatPrice } from '@/utils/helpers';


export interface NearbyLandmarkPin {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lng: number;
}

interface PropertyMapProps {
  listings: Listing[];
  selectedListing: string | null;
  onSelectListing: (id: string | null) => void;
  userLocation: { lat: number; lng: number } | null;
  areaLabel?: string;
  nearbyLandmarks?: NearbyLandmarkPin[];
  pinLocationMode?: boolean;
  onPinUserLocation?: (lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [-6.7924, 39.2083]; // Dar es Salaam

function getCategoryColor(category: Listing['category']): string {
  switch (category) {
    case 'HOTEL':
    case 'LODGE':
      return '#3b82f6'; // glowing blue
    case 'SELF_CONTAINED_ROOM':
      return '#10b981'; // glowing green
    case 'LAND':
      return '#f59e0b'; // glowing amber
    case 'RESTAURANT':
    case 'BAR':
      return '#ec4899'; // glowing rose
    default:
      return '#6366f1';
  }
}

function createMarkerIcon(selected: boolean, category: Listing['category']) {
  const color = selected ? '#f43f5e' : getCategoryColor(category);
  const size = selected ? 20 : 16;
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      <span class="nyumba-pin-ring" style="
        position:absolute;
        inset:0;
        border-radius:9999px;
        background:${color};
      "></span>
      <span style="
        position:relative;
        width:${size}px;height:${size}px;
        border-radius:9999px;
        background:${color};
        border:3px solid #ffffff;
        box-shadow:0 4px 12px rgba(0,0,0,0.4);
        transition:all 0.2s ease;
        display:block;
      "></span>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
  });
}

function createLandmarkIcon(name: string) {
  const safeName = name.replace(/[<>&"]/g, '').slice(0, 24);
  return L.divIcon({
    className: '',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:9999px;background:rgba(15,23,42,0.86);color:#ffffff;border:1.5px solid #f59e0b;box-shadow:0 2px 8px rgba(0,0,0,0.35);font-size:10px;font-weight:600;white-space:nowrap;">
      <span style="color:#fbbf24;">🏨</span>
      <span>${safeName}</span>
    </div>`,
    iconSize: [140, 22],
    iconAnchor: [14, 11],
  });
}

function createUserIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 16px; height: 16px;
      border-radius: 9999px;
      background: #2563eb;
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 8px rgba(37,99,235,0.28);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

// Keeps the map centered / flying to the relevant location on updates
function MapController({
  userLocation,
  selectedListing,
  listings,
  pinLocationMode,
  onPinUserLocation,
}: {
  userLocation: PropertyMapProps['userLocation'];
  selectedListing: string | null;
  listings: Listing[];
  pinLocationMode?: boolean;
  onPinUserLocation?: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useMapEvents({
    click(e) {
      if (pinLocationMode && onPinUserLocation) {
        onPinUserLocation(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    },
  });

  useEffect(() => {
    if (userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], Math.max(map.getZoom(), 15), {
        duration: 0.9,
      });
    }
  }, [userLocation, map]);

  useEffect(() => {
    if (!selectedListing) return;
    const listing = listings.find((l) => l.id === selectedListing);
    if (listing?.latitude != null && listing?.longitude != null) {
      map.flyTo([listing.latitude, listing.longitude], Math.max(map.getZoom(), 15), {
        duration: 1,
      });
    }
  }, [selectedListing, listings, map]);

  return null;
}

export default function PropertyMap({
  listings,
  selectedListing,
  onSelectListing,
  userLocation,
  areaLabel,
  nearbyLandmarks = [],
  pinLocationMode = false,
  onPinUserLocation,
}: PropertyMapProps) {
  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={15}
      maxZoom={20}
      scrollWheelZoom
      className={`h-full w-full z-0 ${pinLocationMode ? 'cursor-crosshair' : ''}`}
    >
      <MapStyleLayer defaultStyle="osm" />

      <MapController
        userLocation={userLocation}
        selectedListing={selectedListing}
        listings={listings}
        pinLocationMode={pinLocationMode}
        onPinUserLocation={onPinUserLocation}
      />

      {/* User location marker (draggable to fine-tune exact position like Google Maps) */}
      {userLocation && (
        <>
          <Circle
            center={[userLocation.lat, userLocation.lng]}
            radius={250}
            pathOptions={{ color: '#2563eb', weight: 1.5, fillOpacity: 0.08 }}
          />
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={createUserIcon()}
            draggable={Boolean(onPinUserLocation)}
            eventHandlers={{
              dragend(e) {
                if (!onPinUserLocation) return;
                const pos = e.target.getLatLng();
                onPinUserLocation(
                  Number(pos.lat.toFixed(6)),
                  Number(pos.lng.toFixed(6))
                );
              },
            }}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1.5">
                <span className="text-sm font-bold text-gray-900 block">
                  📍 You are here{areaLabel ? ` (${areaLabel})` : ''}
                </span>
                <p className="text-[11px] text-gray-500">
                  Drag this blue dot to adjust your exact spot.
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${userLocation.lat},${userLocation.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs font-semibold text-blue-600 hover:underline"
                >
                  Verify in Google Maps →
                </a>
              </div>
            </Popup>
          </Marker>
        </>
      )}

      {/* Real nearby landmarks/hotels from OpenStreetMap (e.g. Mount Meru Hotel) */}
      {nearbyLandmarks.map((lm) => (
        <Marker
          key={`lm-${lm.id}`}
          position={[lm.lat, lm.lng]}
          icon={createLandmarkIcon(lm.name)}
        >
          <Popup>
            <div className="min-w-[190px] space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                Nearby {lm.kind}
              </p>
              <h3 className="font-bold text-gray-900 text-sm">{lm.name}</h3>
              <div className="flex flex-col gap-1 pt-1">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lm.name)}@${lm.lat},${lm.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-center text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg py-1 hover:bg-blue-50"
                >
                  View on Google Maps
                </a>
                <a
                  href={`/rides?dropoff=${encodeURIComponent(lm.name)}`}
                  className="text-center text-xs font-semibold text-white bg-indigo-600 rounded-lg py-1 hover:bg-indigo-700"
                >
                  Request NyumbaRide Here
                </a>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Listing markers */}
      {listings.map((listing) => {
        if (listing.latitude == null || listing.longitude == null) return null;
        const selected = listing.id === selectedListing;
        return (
          <Marker
            key={listing.id}
            position={[listing.latitude, listing.longitude]}
            icon={createMarkerIcon(selected, listing.category)}
            eventHandlers={{ click: () => onSelectListing(listing.id) }}
          >
                        <Popup>
              <div className="min-w-[200px]">
                <h3 className="font-bold text-gray-900 mb-1">{listing.title}</h3>
                <p className="text-indigo-600 font-semibold mb-2">
                  {formatPrice(listing.priceTzs, 'TZS')}
                </p>
                <a
                  href={`/navigate?to=${listing.id}`}
                  className="block w-full text-center text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg py-1.5 hover:opacity-90 transition"
                >
                  Get Directions →
                </a>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
