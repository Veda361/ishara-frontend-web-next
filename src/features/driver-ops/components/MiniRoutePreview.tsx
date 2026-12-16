'use client';

import { MapPin } from 'lucide-react';
import type { Coordinates } from '@ishaara/shared-types';
import {
  GoogleMapView,
  type MapMarkerInput,
} from '@/components/maps/GoogleMapView';

interface MiniRoutePreviewProps {
  distanceKm: number;
  pickupLabel: string;
  dropLabel: string;
  originCoordinates?: Coordinates | null;
  destinationCoordinates?: Coordinates | null;
  routePath?: readonly [number, number][];
}

export function MiniRoutePreview({
  distanceKm,
  pickupLabel,
  dropLabel,
  originCoordinates,
  destinationCoordinates,
  routePath,
}: MiniRoutePreviewProps) {
  const markers: MapMarkerInput[] = [];
  if (originCoordinates) {
    markers.push({
      id: 'mini-pickup',
      latitude: originCoordinates.latitude,
      longitude: originCoordinates.longitude,
      title: pickupLabel,
      label: 'P',
      kind: 'pickup',
    });
  }
  if (destinationCoordinates) {
    markers.push({
      id: 'mini-drop',
      latitude: destinationCoordinates.latitude,
      longitude: destinationCoordinates.longitude,
      title: dropLabel,
      label: 'D',
      kind: 'destination',
    });
  }

  if (markers.length === 0 && (!routePath || routePath.length < 2)) {
    return (
      <div
        style={{
          borderRadius: '14px',
          border: '1px solid #dce6f5',
          background: '#f5f8fd',
          padding: '14px',
          minHeight: '104px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '6px',
        }}
        aria-label={`Route summary from ${pickupLabel} to ${dropLabel}, ${distanceKm} km`}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.78rem',
            fontWeight: 800,
            color: '#0b66f5',
          }}
        >
          <MapPin size={14} aria-hidden="true" />
          <span>{distanceKm} km route</span>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#465475',
          }}
        >
          {pickupLabel} → {dropLabel}
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <GoogleMapView
        markers={markers}
        routePath={routePath}
        height={130}
        showRecenterButton={false}
        ariaLabel={`Route map from ${pickupLabel} to ${dropLabel}`}
      />
      <span
        style={{
          position: 'absolute',
          top: '8px',
          left: '8px',
          backgroundColor: '#ffffff',
          color: 'var(--color-ink-primary)',
          border: '1px solid #dbe4f3',
          borderRadius: '999px',
          padding: '2px 10px',
          fontSize: '0.75rem',
          fontWeight: 700,
          boxShadow: '0 2px 6px rgba(15, 29, 74, 0.08)',
          pointerEvents: 'none',
        }}
      >
        {distanceKm} km
      </span>
    </div>
  );
}
