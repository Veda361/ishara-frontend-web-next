'use client';

import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import type { Coordinates } from '@ishaara/shared-types';
import {
  GoogleMapView,
  type MapMarkerInput,
} from '@/components/maps/GoogleMapView';

export interface RouteMapPreviewProps {
  pickupLabel: string;
  dropLabel: string;
  originCoordinates?: Coordinates | null;
  destinationCoordinates?: Coordinates | null;
  driverCoordinates?: Coordinates | null;
  driverTitle?: string;
  routePath?: readonly [number, number][];
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  regionLabel?: string;
  vehicleProgress?: 'MIDWAY' | 'APPROACHING_PICKUP';
}

export function RouteMapPreview({
  pickupLabel,
  dropLabel,
  originCoordinates,
  destinationCoordinates,
  driverCoordinates,
  driverTitle = 'Current Driver Location',
  routePath,
  distanceMeters,
  durationSeconds,
}: RouteMapPreviewProps) {
  const markers = useMemo<MapMarkerInput[]>(() => {
    const list: MapMarkerInput[] = [];
    if (originCoordinates) {
      list.push({
        id: 'trip-pickup',
        latitude: originCoordinates.latitude,
        longitude: originCoordinates.longitude,
        title: pickupLabel,
        label: 'P',
        kind: 'pickup',
      });
    }
    if (destinationCoordinates) {
      list.push({
        id: 'trip-drop',
        latitude: destinationCoordinates.latitude,
        longitude: destinationCoordinates.longitude,
        title: dropLabel,
        label: 'D',
        kind: 'destination',
      });
    }
    if (driverCoordinates) {
      list.push({
        id: 'driver-live',
        latitude: driverCoordinates.latitude,
        longitude: driverCoordinates.longitude,
        title: driverTitle,
        kind: 'driver',
      });
    }
    return list;
  }, [
    destinationCoordinates,
    driverCoordinates,
    driverTitle,
    dropLabel,
    originCoordinates,
    pickupLabel,
  ]);

  if (markers.length === 0 && (!routePath || routePath.length < 2)) {
    return (
      <div
        role="status"
        style={{
          borderRadius: '18px',
          border: '1px solid #d5e0f4',
          backgroundColor: '#f5f8fd',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: '#465475',
          fontSize: '0.86rem',
          fontWeight: 600,
        }}
      >
        <MapPin size={18} color="#0b46f6" aria-hidden="true" />
        <span>
          Select verified Google Places for <strong>{pickupLabel}</strong> and{' '}
          <strong>{dropLabel}</strong> to display live Google Maps route &amp; ETA.
        </span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <GoogleMapView
        markers={markers}
        routePath={routePath}
        height={240}
        ariaLabel={`Route map from ${pickupLabel} to ${dropLabel}`}
      />
      {typeof distanceMeters === 'number' || typeof durationSeconds === 'number' ? (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            backgroundColor: '#ffffff',
            border: '1px solid #d5e0f4',
            borderRadius: '999px',
            padding: '5px 12px',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#0b46f6',
            boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
            pointerEvents: 'none',
          }}
        >
          {typeof distanceMeters === 'number' ? `${(distanceMeters / 1000).toFixed(1)} km` : ''}
          {typeof distanceMeters === 'number' && typeof durationSeconds === 'number' ? ' · ' : ''}
          {typeof durationSeconds === 'number'
            ? `~${Math.max(1, Math.round(durationSeconds / 60))} min`
            : ''}
        </div>
      ) : null}
    </div>
  );
}
