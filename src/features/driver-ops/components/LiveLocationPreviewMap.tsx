'use client';

import { LocateOff } from 'lucide-react';
import type { Coordinates } from '@ishaara/shared-types';
import { GoogleMapView } from '@/components/maps/GoogleMapView';

interface LiveLocationPreviewMapProps {
  locationLabel: string;
  coordinates?: Coordinates | null;
  kind?: 'driver' | 'sos';
}

export function LiveLocationPreviewMap({
  locationLabel,
  coordinates,
  kind = 'sos',
}: LiveLocationPreviewMapProps) {
  if (!coordinates) {
    return (
      <div
        role="status"
        style={{
          borderRadius: '14px',
          border: '1px solid #e2e8f4',
          backgroundColor: '#f5f8fc',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: '#52607e',
          fontSize: '0.82rem',
          fontWeight: 600,
        }}
        aria-label={`Location status for ${locationLabel}`}
      >
        <LocateOff size={18} color="#dc2626" aria-hidden="true" />
        <span>
          Live GPS coordinates unavailable ({locationLabel}). Grant location access to view pin on Google Maps.
        </span>
      </div>
    );
  }

  return (
    <GoogleMapView
      center={coordinates}
      zoom={15}
      markers={[
        {
          id: 'driver-sos-pin',
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          title: locationLabel,
          kind,
        },
      ]}
      height={160}
      ariaLabel={`Live location map for ${locationLabel}`}
    />
  );
}
