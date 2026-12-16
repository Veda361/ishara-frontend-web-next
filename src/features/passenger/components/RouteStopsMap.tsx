'use client';

import { useMemo } from 'react';
import { Bus, MapPin } from 'lucide-react';
import type { Coordinates, GeoJsonLineStringDto } from '@ishaara/shared-types';
import {
  GoogleMapView,
  type MapMarkerInput,
} from '@/components/maps/GoogleMapView';
import type { LiveJourneyLocation } from '../hooks/usePassengerRealtime';
import type { RideStopSchedule } from '../types';

interface RouteStopsMapProps {
  stops: readonly RideStopSchedule[];
  hasLiveTracking: boolean;
  compact?: boolean;
  onSelectStop?: (stopId: string) => void;
  routeGeometry?: GeoJsonLineStringDto | null;
  originCoordinates?: Coordinates | null;
  destinationCoordinates?: Coordinates | null;
  liveLocation?: LiveJourneyLocation | null;
}

export function RouteStopsMap({
  stops,
  hasLiveTracking,
  compact = false,
  onSelectStop,
  routeGeometry,
  originCoordinates,
  destinationCoordinates,
  liveLocation,
}: RouteStopsMapProps) {
  const firstStop = stops[0];
  const lastStop = stops[stops.length - 1];

  const { markers, routePath } = useMemo(() => {
    const coords = routeGeometry?.coordinates ?? [];
    const firstGeom = coords[0];
    const lastGeom = coords[coords.length - 1];

    const startPoint: Coordinates | null =
      originCoordinates ??
      (firstGeom ? { latitude: firstGeom[1], longitude: firstGeom[0] } : null);
    const endPoint: Coordinates | null =
      destinationCoordinates ??
      (lastGeom ? { latitude: lastGeom[1], longitude: lastGeom[0] } : null);

    const list: MapMarkerInput[] = [];
    if (startPoint) {
      list.push({
        id: 'route-origin',
        latitude: startPoint.latitude,
        longitude: startPoint.longitude,
        title: firstStop?.stopName ?? 'Pickup stop',
        label: 'P',
        kind: 'pickup',
        ...(onSelectStop && firstStop
          ? { onClick: () => onSelectStop(firstStop.stopId) }
          : {}),
      });
    }
    if (endPoint) {
      list.push({
        id: 'route-destination',
        latitude: endPoint.latitude,
        longitude: endPoint.longitude,
        title: lastStop?.stopName ?? 'Destination stop',
        label: 'D',
        kind: 'destination',
        ...(onSelectStop && lastStop
          ? { onClick: () => onSelectStop(lastStop.stopId) }
          : {}),
      });
    }
    if (liveLocation) {
      list.push({
        id: `driver-${liveLocation.driverId}`,
        latitude: liveLocation.latitude,
        longitude: liveLocation.longitude,
        title: 'Live Driver Location',
        kind: 'driver',
      });
    }

    return {
      markers: list,
      routePath: coords.length >= 2 ? coords : undefined,
    };
  }, [
    destinationCoordinates,
    firstStop,
    lastStop,
    liveLocation,
    onSelectStop,
    originCoordinates,
    routeGeometry,
  ]);

  if (markers.length === 0 && !routePath) {
    return (
      <div
        role="status"
        style={{
          borderRadius: '18px',
          border: '1px solid #dce1f5',
          backgroundColor: '#f5f7fc',
          padding: compact ? '18px' : '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: '#515678',
          fontSize: '0.85rem',
          fontWeight: 600,
        }}
      >
        <MapPin size={18} color="#4035f5" aria-hidden="true" />
        <span>
          Route geometry coordinates are pending from backend routing for{' '}
          <strong>
            {firstStop?.stopName ?? 'Origin'} → {lastStop?.stopName ?? 'Destination'}
          </strong>
          .
        </span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }} aria-label="Journey route map">
      <GoogleMapView
        markers={markers}
        routePath={routePath}
        height={compact ? 190 : 280}
        ariaLabel={`Route map from ${firstStop?.stopName ?? 'Pickup'} to ${lastStop?.stopName ?? 'Destination'}`}
      />

      {!compact ? (
        <div
          style={{
            position: 'absolute',
            left: '12px',
            right: '60px',
            bottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            pointerEvents: 'none',
          }}
        >
          {firstStop ? (
            <span
              style={{
                backgroundColor: '#ffffff',
                padding: '4px 10px',
                borderRadius: '10px',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#11152f',
                boxShadow: '0 2px 8px rgba(17,21,47,0.1)',
              }}
            >
              {firstStop.stopName} · {firstStop.arrivalTimeLabel}
            </span>
          ) : null}
          {lastStop ? (
            <span
              style={{
                backgroundColor: '#ffffff',
                padding: '4px 10px',
                borderRadius: '10px',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#11152f',
                boxShadow: '0 2px 8px rgba(17,21,47,0.1)',
              }}
            >
              {lastStop.stopName} · {lastStop.arrivalTimeLabel}
            </span>
          ) : null}
        </div>
      ) : null}

      {hasLiveTracking || liveLocation ? (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            backgroundColor: '#ffffff',
            border: '1px solid #dce1f5',
            borderRadius: '999px',
            padding: '5px 10px',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#4035f5',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
            pointerEvents: 'none',
          }}
        >
          <Bus size={13} aria-hidden="true" />
          <span>
            {liveLocation?.approximateEta
              ? `Live · ~${Math.max(1, Math.round(liveLocation.approximateEta.estimatedDurationSeconds / 60))} min`
              : 'Live Tracking Active'}
          </span>
        </div>
      ) : null}
    </div>
  );
}
