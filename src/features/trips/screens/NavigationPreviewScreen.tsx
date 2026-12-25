'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  Clock,
  Crosshair,
  Flag,
  Info,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { createIshaaraSocketClient, resolvePublicApiBaseUrl } from '@ishaara/api-client';
import type {
  Coordinates,
  JourneyOfferDto,
  JourneyTrackingStateDto,
  RoutePreviewResultDto,
} from '@ishaara/shared-types';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { RouteMapPreview } from '@/features/trips/components/RouteMapPreview';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import {
  buildLocationIngestPayload,
  evaluateTrackingSyncEligibility,
  formatAccuracyMeters,
  formatCoordinatesKey,
  getGpsStatusView,
  isBackendJourneyUuid,
  resolveNavigationTrip,
  shouldRefreshReverseGeocode,
} from '@/features/trips/utils/navigationTelemetry';
import { webApiClient } from '@/lib/api-client';
import {
  DESKTOP_ACCURACY_DISCLAIMER,
  detectDeviceLocationProfile,
} from '@/lib/location/browserGeolocation';
import { useBrowserGeolocation } from '@/lib/location/useBrowserGeolocation';
import styles from './TripScreens.module.css';

export interface NavigationPreviewScreenProps {
  tripId: string;
}

interface ReverseGeocodedPlace {
  coordKey: string;
  formattedAddress: string;
  isApproximate: boolean;
  accuracyMeters: number;
  resolvedAtIso: string;
}

export function NavigationPreviewScreen({
  tripId,
}: NavigationPreviewScreenProps) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { getTripById, hydrated } = useTripCreation();

  const [backendJourney, setBackendJourney] = useState<JourneyOfferDto | null>(null);
  const [backendJourneyLoading, setBackendJourneyLoading] = useState<boolean>(false);
  const [backendJourneyError, setBackendJourneyError] = useState<string | null>(null);

  const [resolvedOrigin, setResolvedOrigin] = useState<Coordinates | null>(null);
  const [resolvedDestination, setResolvedDestination] = useState<Coordinates | null>(null);
  const [routePreview, setRoutePreview] = useState<RoutePreviewResultDto | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [reversePlace, setReversePlace] = useState<ReverseGeocodedPlace | null>(null);
  const [reverseGeocodeLoading, setReverseGeocodeLoading] = useState(false);
  const [reverseGeocodeError, setReverseGeocodeError] = useState<string | null>(null);
  const lastReverseCoordRef = useRef<Coordinates | null>(null);

  const [backendTracking, setBackendTracking] = useState<JourneyTrackingStateDto | null>(
    null,
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [socketBroadcastAt, setSocketBroadcastAt] = useState<string | null>(null);
  const lastSyncMsRef = useRef<number>(0);

  const sessionTrip = getTripById(tripId);
  const candidateJourneyUuid = isBackendJourneyUuid(sessionTrip?.backendJourneyId)
    ? sessionTrip.backendJourneyId
    : isBackendJourneyUuid(tripId)
      ? tripId
      : null;

  // Load authoritative backend journey details when tripId or backendJourneyId is a UUID.
  useEffect(() => {
    if (!guard.authorized || !candidateJourneyUuid) {
      setBackendJourney(null);
      setBackendJourneyLoading(false);
      setBackendJourneyError(null);
      return;
    }

    const controller = new AbortController();
    setBackendJourneyLoading(true);
    setBackendJourneyError(null);

    Promise.all([
      webApiClient.journeys.getById(candidateJourneyUuid, controller.signal),
      webApiClient.tracking.getJourney(candidateJourneyUuid, controller.signal).catch(() => null),
    ])
      .then(([journey, initialTracking]) => {
        if (controller.signal.aborted) return;
        setBackendJourney(journey);
        if (initialTracking) {
          setBackendTracking(initialTracking);
        }
        setBackendJourneyLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setBackendJourney(null);
        setBackendJourneyLoading(false);
        setBackendJourneyError(
          err instanceof Error
            ? err.message
            : 'Unable to load published backend journey details.',
        );
      });

    return () => controller.abort();
  }, [candidateJourneyUuid, guard.authorized]);

  const resolvedTrip = useMemo(
    () =>
      resolveNavigationTrip({
        tripId,
        sessionTrip,
        backendJourney,
      }),
    [backendJourney, sessionTrip, tripId],
  );

  const backendJourneyId = resolvedTrip?.backendJourneyId ?? null;
  const isMockPreview = resolvedTrip?.mode === 'MOCK_PREVIEW';

  // Watch fresh browser geolocation with strict accuracy & staleness checking.
  const geo = useBrowserGeolocation({
    enabled: Boolean(guard.authorized && resolvedTrip),
  });

  // Only expose coordinates to the map marker and telemetry while status is active (never stale).
  const activeDriverCoords =
    geo.isActive && geo.position ? geo.position.coordinates : null;

  // Resolve trip origin/destination coordinates and Google Routes polyline (never using fallback driver coords).
  useEffect(() => {
    if (!guard.authorized || !resolvedTrip) return;
    const tripSnapshot = resolvedTrip;
    const controller = new AbortController();

    async function loadRoute() {
      setRouteError(null);
      try {
        let origin = tripSnapshot.pickupCoordinates;
        let destination = tripSnapshot.dropCoordinates;

        if (!origin) {
          const geoOrigin = await webApiClient.maps.geocode(
            {
              address: `${tripSnapshot.pickupName}, ${tripSnapshot.pickupAddress}`.trim(),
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
              address: `${tripSnapshot.dropName}, ${tripSnapshot.dropAddress}`.trim(),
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
  }, [guard.authorized, resolvedTrip]);

  // Reverse geocode validated driver coordinates and invalidate previous cached place names immediately on movement.
  useEffect(() => {
    if (!guard.authorized || !geo.isActive || !geo.position) {
      if (!geo.isActive) {
        setReversePlace(null);
        setReverseGeocodeError(null);
        lastReverseCoordRef.current = null;
      }
      return;
    }

    const coords = geo.position.coordinates;
    const accuracyMeters = geo.position.accuracyMeters;
    const isLowAccuracy = geo.position.isLowAccuracy;
    const coordKey = formatCoordinatesKey(coords);

    if (
      lastReverseCoordRef.current &&
      !shouldRefreshReverseGeocode(lastReverseCoordRef.current, coords)
    ) {
      return;
    }

    // Clear stale place name immediately whenever coordinates move past threshold.
    setReversePlace(null);
    const controller = new AbortController();
    lastReverseCoordRef.current = coords;
    setReverseGeocodeLoading(true);
    setReverseGeocodeError(null);

    webApiClient.maps
      .reverseGeocode(coords, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setReversePlace({
          coordKey,
          formattedAddress: result.formattedAddress,
          isApproximate: isLowAccuracy,
          accuracyMeters,
          resolvedAtIso: new Date().toISOString(),
        });
        setReverseGeocodeLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setReverseGeocodeError(
          err instanceof Error
            ? err.message
            : 'Unable to resolve street address for current coordinates.',
        );
        setReverseGeocodeLoading(false);
      });

    return () => controller.abort();
  }, [geo.isActive, geo.position, guard.authorized]);

  // Sync validated, high-enough-accuracy GPS fixes to backend /api/v1/tracking/location.
  useEffect(() => {
    if (!guard.authorized || !resolvedTrip) return;

    const eligibility = evaluateTrackingSyncEligibility({
      backendJourneyId,
      status: geo.status,
      position: geo.position,
      nowMs: Date.now(),
      lastSyncMs: lastSyncMsRef.current,
    });

    if (!eligibility.allowed) {
      if (eligibility.reason === 'COARSE_ACCURACY_NOT_SYNCED' && geo.position) {
        setSyncNotice(
          `Current fix accuracy (${formatAccuracyMeters(geo.position.accuracyMeters)}) is too coarse for live dispatch tracking and was NOT sent to the server, preserving accurate telemetry history.`,
        );
        setSyncError(null);
      } else if (eligibility.reason === 'NO_ACTIVE_FIX') {
        setSyncNotice(null);
      }
      return;
    }

    if (!backendJourneyId || !geo.position) return;

    lastSyncMsRef.current = Date.now();
    setSyncNotice(null);

    const payload = buildLocationIngestPayload(backendJourneyId, geo.position);
    void webApiClient.tracking
      .ingestLocation(payload)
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
  }, [backendJourneyId, geo.position, geo.status, guard.authorized, resolvedTrip]);

  // Subscribe to authorized Socket.IO journey room for live broadcast confirmation on published journeys.
  useEffect(() => {
    if (!guard.authorized || !backendJourneyId) {
      setSocketBroadcastAt(null);
      return;
    }

    const client = createIshaaraSocketClient({
      baseUrl: resolvePublicApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
    });

    const handleLocationBroadcast = (envelope: {
      occurredAt: string;
      payload: { journeyId: string; recordedAt?: string };
    }) => {
      if (envelope.payload.journeyId === backendJourneyId) {
        setSocketBroadcastAt(envelope.payload.recordedAt || envelope.occurredAt);
      }
    };

    const joinJourneyRoom = () => {
      void client.joinRoom(`journey:${backendJourneyId}`);
    };

    const unsubscribeLocation = client.onEvent(
      'driver.location.updated.v1',
      handleLocationBroadcast,
    );
    client.socket.on('connect', joinJourneyRoom);
    client.connect();
    if (client.socket.connected) {
      joinJourneyRoom();
    }

    return () => {
      unsubscribeLocation();
      client.socket.off('connect', joinJourneyRoom);
      client.disconnect();
    };
  }, [backendJourneyId, guard.authorized]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Navigation" />;
  }

  if (backendJourneyLoading || (!hydrated && !backendJourney)) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <LoadingState label="Loading navigation telemetry..." />
          </div>
        </main>
      </DriverAppShell>
    );
  }

  if (!resolvedTrip) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.emptyBox}>
              <h1 className={styles.heading}>Navigation unavailable</h1>
              <p className={styles.subtitle}>
                {backendJourneyError ?? (
                  <>
                    Trip <code>{tripId}</code> could not be found in published journeys or your session preview.
                  </>
                )}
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

  const gpsView = getGpsStatusView(geo.status, geo.position);
  const deviceProfile =
    geo.position?.deviceProfile ?? detectDeviceLocationProfile();
  const isDesktopEnvironment = deviceProfile.environment === 'DESKTOP_OR_LAPTOP';
  const matchedReversePlace =
    reversePlace &&
    activeDriverCoords &&
    reversePlace.coordKey === formatCoordinatesKey(activeDriverCoords)
      ? reversePlace
      : null;
  const etaSummary = backendTracking?.latestLocation?.approximateEta
    ? `~${Math.max(1, Math.round(backendTracking.latestLocation.approximateEta.estimatedDurationSeconds / 60))} min (${(backendTracking.latestLocation.approximateEta.remainingDistanceMeters / 1000).toFixed(1)} km)`
    : routePreview
      ? `~${Math.max(1, Math.round(routePreview.durationSeconds / 60))} min (${(routePreview.distanceMeters / 1000).toFixed(1)} km)`
      : typeof resolvedTrip.initialDurationSeconds === 'number' &&
          typeof resolvedTrip.initialDistanceMeters === 'number'
        ? `~${Math.max(1, Math.round(resolvedTrip.initialDurationSeconds / 60))} min (${(resolvedTrip.initialDistanceMeters / 1000).toFixed(1)} km)`
        : 'Calculating...';

  const badgeColors =
    gpsView.tone === 'success'
      ? { bg: '#ecfdf5', border: '#86efac', text: '#166534' }
      : gpsView.tone === 'warning'
        ? { bg: '#fffbeb', border: '#fcd34d', text: '#92400e' }
        : gpsView.tone === 'danger'
          ? { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b' }
          : { bg: '#f1f5f9', border: '#cbd5e1', text: '#334155' };

  const driverMarkerTitle =
    activeDriverCoords && geo.position
      ? `${gpsView.badgeLabel} (${formatAccuracyMeters(geo.position.accuracyMeters)})`
      : 'Current Driver Location';

  return (
    <DriverAppShell activeTab="trips">
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.pageHeader}>
            <button
              type="button"
              onClick={() =>
                isMockPreview
                  ? router.push(APP_ROUTES.driver.tripReady(resolvedTrip.displayId))
                  : router.push(`${APP_ROUTES.driver.dashboard}?tab=trips`)
              }
              className={styles.backBtn}
              aria-label="Back to Trips"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Active Journey Navigation</h1>
              <p className={styles.subtitle}>
                {backendJourneyId
                  ? `Backend Journey Dispatch (${backendTracking?.status ?? resolvedTrip.statusLabel})`
                  : 'Local preview trip only · Publish a real journey for live dispatch tracking'}
              </p>
            </div>

            <span className={styles.tripIdBadge}>{resolvedTrip.displayId}</span>
          </header>

          {isMockPreview ? (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: '14px',
                border: '1px solid #bfdbfe',
                backgroundColor: '#eff6ff',
                color: '#1e3a8a',
                fontSize: '0.84rem',
                lineHeight: 1.45,
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
              }}
            >
              <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <div>
                <strong>Mock / Session Preview Trip ({resolvedTrip.displayId}):</strong>{' '}
                This trip is stored only in your browser session without a published backend journey ID. Real browser geolocation is shown below for preview only — no telemetry is transmitted to backend dispatch or passengers.
              </div>
            </div>
          ) : null}

          <div className={styles.navBanner}>
            <span className={styles.navIconCircle} aria-hidden="true">
              <Navigation size={20} />
            </span>
            <div className={styles.navCopy}>
              <p className={styles.navLabel}>Route destination</p>
              <p className={styles.navTarget}>{resolvedTrip.dropName}</p>
              <p className={styles.navAddr}>{resolvedTrip.dropAddress}</p>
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

          {geo.errorMessage ? (
            <div
              role="alert"
              style={{
                padding: '12px 14px',
                borderRadius: '14px',
                border: `1px solid ${badgeColors.border}`,
                backgroundColor: badgeColors.bg,
                color: badgeColors.text,
                fontSize: '0.84rem',
                fontWeight: 600,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span>{geo.errorMessage}</span>
              <button
                type="button"
                onClick={geo.restart}
                style={{
                  border: `1px solid ${badgeColors.border}`,
                  backgroundColor: '#ffffff',
                  color: badgeColors.text,
                  borderRadius: '999px',
                  padding: '5px 10px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>Retry GPS</span>
              </button>
            </div>
          ) : null}

          {geo.isActive && geo.position && (geo.isLowAccuracy || isDesktopEnvironment) ? (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: '14px',
                border: '1px solid #fcd34d',
                backgroundColor: '#fffbeb',
                color: '#78350f',
                fontSize: '0.83rem',
                lineHeight: 1.45,
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <div>
                <strong>
                  {geo.isLowAccuracy
                    ? `Approximate Location (${formatAccuracyMeters(geo.position.accuracyMeters)}):`
                    : `Desktop / Laptop Browser Disclosure (${formatAccuracyMeters(geo.position.accuracyMeters)}):`}
                </strong>{' '}
                {geo.isDesktopEstimated || isDesktopEnvironment
                  ? DESKTOP_ACCURACY_DISCLAIMER
                  : 'Current location fix exceeds the 100 m accuracy threshold. Displayed coordinates and street address are approximate.'}
              </div>
            </div>
          ) : null}

          {syncNotice ? (
            <div className={styles.overviewBox} role="status">
              <p style={{ margin: 0, color: '#92400e', fontSize: '0.84rem', fontWeight: 600 }}>
                {syncNotice}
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
            pickupLabel={resolvedTrip.pickupName}
            dropLabel={resolvedTrip.dropName}
            originCoordinates={resolvedOrigin ?? resolvedTrip.pickupCoordinates}
            destinationCoordinates={resolvedDestination ?? resolvedTrip.dropCoordinates}
            driverCoordinates={activeDriverCoords}
            driverTitle={driverMarkerTitle}
            routePath={routePreview?.geometry.coordinates ?? resolvedTrip.initialRoutePath}
            distanceMeters={
              backendTracking?.latestLocation?.approximateEta?.remainingDistanceMeters ??
              routePreview?.distanceMeters ??
              resolvedTrip.initialDistanceMeters
            }
            durationSeconds={
              backendTracking?.latestLocation?.approximateEta?.estimatedDurationSeconds ??
              routePreview?.durationSeconds ??
              resolvedTrip.initialDurationSeconds
            }
          />

          <section className={styles.overviewBox} aria-label="Route and GPS telemetry overview">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <h2 className={styles.overviewTitle}>Live Telemetry Status</h2>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: badgeColors.bg,
                  border: `1px solid ${badgeColors.border}`,
                  color: badgeColors.text,
                }}
              >
                {gpsView.badgeLabel}
              </span>
            </div>

            <ol className={styles.overviewSteps}>
              <li>
                <Radio size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Location Availability &amp; Device:{' '}
                  {geo.isActive ? 'Available' : 'Location unavailable'} ·{' '}
                  {deviceProfile.platformLabel} (
                  {geo.isActive && gpsView.isConfirmedAccurate && !isDesktopEnvironment
                    ? 'Fresh high-accuracy fix'
                    : geo.isActive
                      ? 'Approximate / uncertified browser fix'
                      : 'No active fix'}
                  )
                </span>
              </li>
              <li>
                <Radio size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Coordinates:{' '}
                  {activeDriverCoords
                    ? `${activeDriverCoords.latitude.toFixed(5)}, ${activeDriverCoords.longitude.toFixed(5)}`
                    : 'No fresh validated coordinates available'}
                </span>
              </li>
              <li>
                <Crosshair size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Accuracy &amp; Source:{' '}
                  {geo.isActive && geo.position
                    ? `${formatAccuracyMeters(geo.position.accuracyMeters)} · ${gpsView.sourceLabel}`
                    : gpsView.sourceLabel}
                </span>
              </li>
              <li>
                <Clock size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Last Updated:{' '}
                  {geo.isActive && geo.lastUpdatedAt
                    ? new Date(geo.lastUpdatedAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : geo.status === 'STALE'
                      ? 'Stale location (expired)'
                      : 'Location unavailable'}
                </span>
              </li>
              <li>
                <MapPin size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Detected Location:{' '}
                  {!geo.isActive
                    ? 'Unavailable until a fresh valid position is received'
                    : reverseGeocodeLoading
                      ? 'Resolving address from Google Geocoding...'
                      : matchedReversePlace
                        ? `${matchedReversePlace.formattedAddress}${
                            matchedReversePlace.isApproximate || isDesktopEnvironment
                              ? ` (Approximate — ${formatAccuracyMeters(matchedReversePlace.accuracyMeters)})`
                              : ''
                          }`
                        : reverseGeocodeError ?? 'Unable to resolve street address'}
                </span>
              </li>
              {backendJourneyId ? (
                <li>
                  <Radio size={15} color="#16a34a" aria-hidden="true" />
                  <span>
                    Backend Dispatch Sync:{' '}
                    {backendTracking?.latestLocation
                      ? `Synced at ${new Date(backendTracking.latestLocation.recordedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                      : 'Awaiting eligible GPS telemetry'}
                    {socketBroadcastAt
                      ? ` · Socket.IO broadcast confirmed (${new Date(socketBroadcastAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })})`
                      : ''}
                  </span>
                </li>
              ) : null}
              <li>
                <MapPin size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Pickup: {resolvedTrip.pickupName} ({resolvedTrip.pickupAddress})
                </span>
              </li>
              <li>
                <Flag size={15} color="#16a34a" aria-hidden="true" />
                <span>
                  Drop: {resolvedTrip.dropName} ({resolvedTrip.dropAddress})
                </span>
              </li>
            </ol>
          </section>

          <div className={styles.rowActions}>
            {isMockPreview ? (
              <PrimaryButton
                href={APP_ROUTES.driver.tripReady(resolvedTrip.displayId)}
                variant="driver"
                size="lg"
                fullWidth
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Back to Trip Ready</span>
              </PrimaryButton>
            ) : (
              <PrimaryButton
                href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
                variant="driver"
                size="lg"
                fullWidth
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Back to Driver Trips</span>
              </PrimaryButton>
            )}

            {isMockPreview ? (
              <SecondaryButton
                href={APP_ROUTES.driver.tripDetails(resolvedTrip.displayId)}
                size="lg"
                fullWidth
              >
                View Trip Details
              </SecondaryButton>
            ) : null}
          </div>
        </div>
      </main>
    </DriverAppShell>
  );
}
