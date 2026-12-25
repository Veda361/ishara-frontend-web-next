'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, LocateFixed, MapPin } from 'lucide-react';
import {
  GoogleMapsLoadError,
  loadGoogleMapsApi,
} from '@/lib/maps/googleMapsLoader';
import { MapErrorBoundary } from './MapErrorBoundary';

export type MapMarkerKind = 'pickup' | 'destination' | 'driver' | 'stop' | 'sos';

export interface MapMarkerInput {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  label?: string;
  kind: MapMarkerKind;
  onClick?: () => void;
}

export interface GoogleMapViewProps {
  center?: { latitude: number; longitude: number };
  zoom?: number;
  markers?: readonly MapMarkerInput[];
  /** GeoJSON LineString coordinates in [longitude, latitude] order */
  routePath?: readonly [number, number][];
  encodedPolyline?: string | null;
  fitBounds?: boolean;
  height?: number | string;
  ariaLabel?: string;
  emptyStateLabel?: string;
  showRecenterButton?: boolean;
  /** Allows clicking anywhere on the map to choose a manual coordinate pin. */
  interactiveSelection?: boolean;
  onSelectCoordinates?: (coords: { latitude: number; longitude: number }) => void;
  onMapError?: (err: GoogleMapsLoadError) => void;
}

const DEFAULT_CENTER = { lat: 25.4484, lng: 78.5685 }; // Central Jhansi hub

function getMarkerColors(kind: MapMarkerKind): { fill: string; stroke: string; scale: number } {
  switch (kind) {
    case 'pickup':
      return { fill: '#10b981', stroke: '#ffffff', scale: 9 };
    case 'destination':
      return { fill: '#ef4444', stroke: '#ffffff', scale: 9 };
    case 'driver':
      return { fill: '#11152f', stroke: '#ffffff', scale: 10 };
    case 'sos':
      return { fill: '#dc2626', stroke: '#fee2e2', scale: 11 };
    case 'stop':
    default:
      return { fill: '#4035f5', stroke: '#ffffff', scale: 7 };
  }
}

function GoogleMapCanvas({
  center,
  zoom = 13,
  markers = [],
  routePath,
  encodedPolyline,
  fitBounds = true,
  height = 260,
  ariaLabel = 'Interactive Google Map',
  emptyStateLabel,
  showRecenterButton = true,
  interactiveSelection = false,
  onSelectCoordinates,
  onMapError,
}: GoogleMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerInstancesRef = useRef<google.maps.Marker[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const lastBoundsRef = useRef<google.maps.LatLngBounds | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resolvedCenter = useMemo(() => {
    if (center) {
      return { lat: center.latitude, lng: center.longitude };
    }
    const first = markers[0];
    if (first) {
      return { lat: first.latitude, lng: first.longitude };
    }
    const firstCoord = routePath?.[0];
    if (firstCoord) {
      return { lat: firstCoord[1], lng: firstCoord[0] };
    }
    return DEFAULT_CENTER;
  }, [center, markers, routePath]);

  const applyViewport = useCallback(
    (maps: typeof google.maps, map: google.maps.Map, bounds: google.maps.LatLngBounds | null) => {
      if (fitBounds && bounds && !bounds.isEmpty()) {
        map.fitBounds(bounds, { top: 36, right: 36, bottom: 36, left: 36 });
        const listener = maps.event.addListenerOnce(map, 'idle', () => {
          const currentZoom = map.getZoom();
          if (typeof currentZoom === 'number' && currentZoom > 16) {
            map.setZoom(16);
          }
        });
        void listener;
      } else {
        map.setCenter(resolvedCenter);
        map.setZoom(zoom);
      }
    },
    [fitBounds, resolvedCenter, zoom],
  );

  const initialCenterRef = useRef(resolvedCenter);
  const initialZoomRef = useRef(zoom);
  const onMapErrorRef = useRef(onMapError);
  onMapErrorRef.current = onMapError;

  // Initialize map loader and instance strictly once per mount; coordinate changes update markers/viewport below.
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    loadGoogleMapsApi()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        if (!mapRef.current) {
          mapRef.current = new maps.Map(containerRef.current, {
            center: initialCenterRef.current,
            zoom: initialZoomRef.current,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            zoomControl: true,
            clickableIcons: false,
          });
        }
        setStatus('ready');
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const normalized =
          err instanceof GoogleMapsLoadError
            ? err
            : new GoogleMapsLoadError(
                'NETWORK_ERROR',
                'Unable to load Google Maps. Check your network connection or API key.',
              );
        setStatus('error');
        setErrorMessage(normalized.message);
        onMapErrorRef.current?.(normalized);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronize markers & route polyline with cleanup
  useEffect(() => {
    if (status !== 'ready' || !mapRef.current || !window.google?.maps) return;
    const maps = window.google.maps;
    const map = mapRef.current;

    for (const existing of markerInstancesRef.current) {
      maps.event.clearInstanceListeners(existing);
      existing.setMap(null);
    }
    markerInstancesRef.current = [];

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    const bounds = new maps.LatLngBounds();
    let hasPoints = false;

    let pathPoints: google.maps.LatLngLiteral[] = [];
    if (routePath && routePath.length >= 2) {
      pathPoints = routePath.map(([lng, lat]) => ({ lat, lng }));
    } else if (encodedPolyline && maps.geometry?.encoding?.decodePath) {
      try {
        pathPoints = maps.geometry.encoding
          .decodePath(encodedPolyline)
          .map((latLng) => ({ lat: latLng.lat(), lng: latLng.lng() }));
      } catch {
        pathPoints = [];
      }
    }

    if (pathPoints.length >= 2) {
      polylineRef.current = new maps.Polyline({
        path: pathPoints,
        geodesic: true,
        strokeColor: '#4035f5',
        strokeOpacity: 0.9,
        strokeWeight: 5,
        map,
      });
      for (const pt of pathPoints) {
        bounds.extend(pt);
        hasPoints = true;
      }
    }

    for (const item of markers) {
      if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) continue;
      const pos = { lat: item.latitude, lng: item.longitude };
      const style = getMarkerColors(item.kind);
      const marker = new maps.Marker({
        position: pos,
        map,
        title: item.title,
        label: item.label
          ? {
              text: item.label,
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: '700',
            }
          : undefined,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          fillColor: style.fill,
          fillOpacity: 1,
          strokeColor: style.stroke,
          strokeWeight: 2.5,
          scale: style.scale,
        },
        zIndex: item.kind === 'driver' || item.kind === 'sos' ? 30 : 20,
      });

      if (item.onClick) {
        marker.addListener('click', item.onClick);
      }

      markerInstancesRef.current.push(marker);
      bounds.extend(pos);
      hasPoints = true;
    }

    lastBoundsRef.current = hasPoints ? bounds : null;
    applyViewport(maps, map, lastBoundsRef.current);

    return () => {
      for (const existing of markerInstancesRef.current) {
        maps.event.clearInstanceListeners(existing);
        existing.setMap(null);
      }
      markerInstancesRef.current = [];
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, [applyViewport, encodedPolyline, markers, routePath, status]);

  // Attach click-to-select pin listener when interactive manual pickup mode is enabled.
  useEffect(() => {
    if (status !== 'ready' || !mapRef.current || !window.google?.maps) return;
    const maps = window.google.maps;
    const map = mapRef.current;

    map.setOptions({
      draggableCursor: interactiveSelection && onSelectCoordinates ? 'crosshair' : undefined,
    });

    if (!interactiveSelection || !onSelectCoordinates) {
      return;
    }

    const clickListener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
      const lat = event.latLng?.lat();
      const lng = event.latLng?.lng();
      if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
        onSelectCoordinates({ latitude: lat, longitude: lng });
      }
    });

    return () => {
      maps.event.removeListener(clickListener);
      map.setOptions({ draggableCursor: undefined });
    };
  }, [interactiveSelection, onSelectCoordinates, status]);

  // Dispose map listeners on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current && window.google?.maps?.event) {
        window.google.maps.event.clearInstanceListeners(mapRef.current);
      }
      mapRef.current = null;
    };
  }, []);

  const handleRecenter = () => {
    if (!mapRef.current || !window.google?.maps) return;
    applyViewport(window.google.maps, mapRef.current, lastBoundsRef.current);
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '18px',
        overflow: 'hidden',
        border: '1px solid #dce1f5',
        backgroundColor: '#eff3fb',
        minHeight: typeof height === 'number' ? `${height}px` : height,
      }}
    >
      <div
        ref={containerRef}
        role="region"
        aria-label={ariaLabel}
        style={{
          width: '100%',
          height: typeof height === 'number' ? `${height}px` : height,
        }}
      />

      {status === 'loading' ? (
        <div
          role="status"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: 'rgba(239, 243, 251, 0.92)',
            color: '#47506a',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <MapPin size={16} aria-hidden="true" />
          <span>Loading Google Map...</span>
        </div>
      ) : null}

      {status === 'error' ? (
        <div
          role="alert"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            textAlign: 'center',
            gap: '8px',
            backgroundColor: '#fff7f7',
            color: '#9b1c1c',
            fontSize: '0.84rem',
          }}
        >
          <AlertCircle size={20} aria-hidden="true" />
          <p style={{ margin: 0, fontWeight: 700 }}>Map unavailable</p>
          <p style={{ margin: 0, maxWidth: '340px', color: '#7f1d1d' }}>
            {errorMessage ?? emptyStateLabel ?? 'Unable to initialize Google Maps.'}
          </p>
        </div>
      ) : null}

      {status === 'ready' && showRecenterButton ? (
        <button
          type="button"
          onClick={handleRecenter}
          style={{
            position: 'absolute',
            right: '12px',
            bottom: '12px',
            width: '38px',
            height: '38px',
            borderRadius: '12px',
            border: '1px solid #d7ddf2',
            backgroundColor: '#ffffff',
            color: '#4035f5',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(17, 21, 47, 0.14)',
          }}
          aria-label="Recenter map"
          title="Recenter map"
        >
          <LocateFixed size={18} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function GoogleMapView(props: GoogleMapViewProps) {
  return (
    <MapErrorBoundary>
      <GoogleMapCanvas {...props} />
    </MapErrorBoundary>
  );
}

