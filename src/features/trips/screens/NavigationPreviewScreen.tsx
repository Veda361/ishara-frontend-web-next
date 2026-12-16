'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronLeft,
  Flag,
  MapPin,
  Navigation,
  Radio,
} from 'lucide-react';
import type { Coordinates, JourneyTrackingStateDto, RoutePreviewResultDto } from '@ishaara/shared-types';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { RouteMapPreview } from '@/features/trips/components/RouteMapPreview';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { webApiClient } from '@/lib/api-client';
import styles from './TripScreens.module.css';

export interface NavigationPreviewScreenProps {
  tripId: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function NavigationPreviewScreen({
  tripId,
}: NavigationPreviewScreenProps) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { getTripById } = useTripCreation();

  const [resolvedOrigin, setResolvedOrigin] = useState<Coordinates | null>(null);
  const [resolvedDestination, setResolvedDestination] = useState<Coordinates | null>(null);
  const [routePreview, setRoutePreview] = useState<RoutePreviewResultDto | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [driverCoords, setDriverCoords] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<
    'IDLE' | 'TRACKING' | 'PERMISSION_DENIED' | 'UNAVAILABLE'
  >('IDLE');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [backendTracking, setBackendTracking] = useState<JourneyTrackingStateDto | null>(
    null,
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const lastSyncMsRef = useRef<number>(0);

  const trip = getTripById(tripId);
  const backendJourneyId =
    trip?.backendJourneyId ?? (trip && UUID_REGEX.test(trip.id) ? trip.id : null);

  // Resolve origin/destination coordinates and Google Routes polyline
  useEffect(() => {
    if (!guard.authorized || !trip) return;
    const controller = new AbortController();

    async function loadRoute() {
      if (!trip) return;
      setRouteError(null);
      try {
        let origin = trip.pickup.coordinates ?? null;
        let destination = trip.drop.coordinates ?? null;

        if (!origin) {
          const geoOrigin = await webApiClient.maps.geocode(
            {
              address: `${trip.pickup.name}, ${trip.pickup.address}`.trim(),
              regionCode: 'IN',
            },
            controller.signal,
          );
          origin = {
            latitude: geoOrigin.latitude,
            longitude: geoOrigin.longitude,
          };
        }

        if (!destination) {
          const geoDest = await webApiClient.maps.geocode(
            {
              address: `${trip.drop.name}, ${trip.drop.address}`.trim(),
              regionCode: 'IN',
            },
            controller.signal,
          );
          destination = {
            latitude: geoDest.latitude,
            longitude: geoDest.longitude,
          };
        }

        if (controller.signal.aborted) return;
        setResolvedOrigin(origin);
        setResolvedDestination(destination);

        const route = await webApiClient.maps.previewRoute(
          { origin, destination },
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setRoutePreview(route);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setRouteError(
          err instanceof Error
            ? err.message
            : 'Unable to calculate live route geometry from Google Routes API.',
        );
      }
    }

    void loadRoute();
    return () => controller.abort();
  }, [guard.authorized, trip]);

  // Watch real device GPS and forward authorized updates to /api/v1/tracking/location
  useEffect(() => {
    if (!guard.authorized || !trip) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('UNAVAILABLE');
      setGpsError('Browser geolocation API is not supported on this device.');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setDriverCoords(coords);
        setGpsStatus('TRACKING');
        setGpsError(null);

        if (!backendJourneyId) return;
        const now = Date.now();
        if (now - lastSyncMsRef.current < 5_000) return;
        lastSyncMsRef.current = now;

        const speedKmh =
          typeof position.coords.speed === 'number' && position.coords.speed >= 0
            ? Number((position.coords.speed * 3.6).toFixed(1))
            : undefined;
        const heading =
          typeof position.coords.heading === 'number' &&
          Number.isFinite(position.coords.heading) &&
          position.coords.heading >= 0 &&
          position.coords.heading <= 360
            ? position.coords.heading
            : undefined;

        void webApiClient.tracking
          .ingestLocation({
            journeyId: backendJourneyId,
            latitude: coords.latitude,
            longitude: coords.longitude,
            ...(typeof position.coords.accuracy === 'number'
              ? { accuracyMeters: Math.max(0.5, position.coords.accuracy) }
              : {}),
            ...(speedKmh !== undefined ? { speedKmh } : {}),
            ...(heading !== undefined ? { heading } : {}),
            recordedAt: new Date(position.timestamp || Date.now()).toISOString(),
          })
          .then((state) => {
            setBackendTracking(state);
            setSyncError(null);
          })
          .catch((err: unknown) => {
            setSyncError(
              err instanceof Error
                ? err.message
                : 'Unable to sync GPS telemetry with tracking service.',
            );
          });
      },
      (geoErr) => {
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setGpsStatus('PERMISSION_DENIED');
          setGpsError(
            'Location permission denied. Enable browser location permissions to stream live driver GPS.',
          );
        } else {
          setGpsStatus('UNAVAILABLE');
          setGpsError('Device GPS position is currently unavailable.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 12_000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [backendJourneyId, guard.authorized, trip]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Navigation" />;
  }

  if (!trip) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.emptyBox}>
              <h1 className={styles.heading}>Navigation unavailable</h1>
              <p className={styles.subtitle}>
                Trip <code>{tripId}</code> could not be found.
              </p>
              <PrimaryButton
                href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
                variant="driver"
                size="md"
              >
                Back to Trips
              </PrimaryButton>
            </div>
          </div>
        </main>
      </DriverAppShell>
    );
  }

  const etaSummary = backendTracking?.latestLocation?.approximateEta
    ? `~${Math.max(1, Math.round(backendTracking.latestLocation.approximateEta.estimatedDurationSeconds / 60))} min (${(backendTracking.latestLocation.approximateEta.remainingDistanceMeters / 1000).toFixed(1)} km)`
    : routePreview
      ? `~${Math.max(1, Math.round(routePreview.durationSeconds / 60))} min (${(routePreview.distanceMeters / 1000).toFixed(1)} km)`
      : 'Calculating...';

  return (
    <DriverAppShell activeTab="trips">
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.pageHeader}>
            <button
              type="button"
              onClick={() => router.push(APP_ROUTES.driver.tripReady(trip.id))}
              className={styles.backBtn}
              aria-label="Back to Trip Ready"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Active Journey Navigation</h1>
              <p className={styles.subtitle}>
                {backendJourneyId
                  ? `Connected to dispatch tracking (${backendTracking?.status ?? 'ACTIVE'})`
                  : 'Route preview mode · Publish trip for authoritative dispatch tracking'}
              </p>
            </div>

            <span className={styles.tripIdBadge}>{trip.id}</span>
          </header>

          <div className={styles.navBanner}>
            <span className={styles.navIconCircle} aria-hidden="true">
              <Navigation size={20} />
            </span>
            <div className={styles.navCopy}>
              <p className={styles.navLabel}>Route destination</p>
              <p className={styles.navTarget}>{trip.drop.name}</p>
              <p className={styles.navAddr}>{trip.drop.address}</p>
            </div>
            <div className={styles.distBadge}>
              <span className={styles.distLabel}>Route ETA</span>
              <span className={styles.distValue}>{etaSummary}</span>
            </div>
          </div>

          {routeError ? (
            <div className={styles.overviewBox} role="alert">
              <p style={{ margin: 0, color: '#b91c1c', fontWeight: 600 }}>
                {routeError}
              </p>
            </div>
          ) : null}

          {gpsError ? (
            <div className={styles.overviewBox} role="alert">
              <p style={{ margin: 0, color: '#b45309', fontWeight: 600 }}>
                {gpsError}
              </p>
            </div>
          ) : null}

          {syncError ? (
            <div className={styles.overviewBox} role="alert">
              <p style={{ margin: 0, color: '#b91c1c', fontWeight: 600 }}>
                Tracking sync issue: {syncError}
              </p>
            </div>
          ) : null}

          <RouteMapPreview
            pickupLabel={trip.pickup.name}
            dropLabel={trip.drop.name}
            originCoordinates={resolvedOrigin}
            destinationCoordinates={resolvedDestination}
            driverCoordinates={driverCoords}
            routePath={routePreview?.geometry.coordinates}
            distanceMeters={
              backendTracking?.latestLocation?.approximateEta?.remainingDistanceMeters ??
              routePreview?.distanceMeters ??
              null
            }
            durationSeconds={
              backendTracking?.latestLocation?.approximateEta?.estimatedDurationSeconds ??
              routePreview?.durationSeconds ??
              null
            }
          />

          <section className={styles.overviewBox} aria-label="Route overview">
            <h2 className={styles.overviewTitle}>Live Telemetry Status</h2>
            <ol className={styles.overviewSteps}>
              <li>
                <Radio size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  GPS Status:{' '}
                  {gpsStatus === 'TRACKING' && driverCoords
                    ? `Active (${driverCoords.latitude.toFixed(4)}, ${driverCoords.longitude.toFixed(4)})`
                    : gpsStatus === 'PERMISSION_DENIED'
                      ? 'Location permission denied'
                      : gpsStatus === 'UNAVAILABLE'
                        ? 'GPS unavailable'
                        : 'Waiting for GPS fix...'}
                </span>
              </li>
              <li>
                <MapPin size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Pickup: {trip.pickup.name} ({trip.pickup.address})
                </span>
              </li>
              <li>
                <Flag size={15} color="#16a34a" aria-hidden="true" />
                <span>
                  Drop: {trip.drop.name} ({trip.drop.address})
                </span>
              </li>
            </ol>
          </section>

          <div className={styles.rowActions}>
            <PrimaryButton
              href={APP_ROUTES.driver.tripReady(trip.id)}
              variant="driver"
              size="lg"
              fullWidth
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Back to Trip Ready</span>
            </PrimaryButton>

            <SecondaryButton
              href={APP_ROUTES.driver.tripDetails(trip.id)}
              size="lg"
              fullWidth
            >
              View Trip Details
            </SecondaryButton>
          </div>
        </div>
      </main>
    </DriverAppShell>
  );
}
