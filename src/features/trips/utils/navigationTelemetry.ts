import type { Coordinates, JourneyOfferDto } from '@ishaara/shared-types';
import type {
  BrowserGeolocationStatus,
  ValidatedBrowserPosition,
} from '@/lib/location/browserGeolocation';
import type { Trip } from '@/features/trips/types';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const MAX_BACKEND_SYNC_ACCURACY_METERS = 500;
export const REVERSE_GEOCODE_MOVE_THRESHOLD_METERS = 25;

export interface ResolvedNavigationTrip {
  mode: 'BACKEND_LIVE' | 'MOCK_PREVIEW';
  displayId: string;
  backendJourneyId: string | null;
  pickupName: string;
  pickupAddress: string;
  pickupCoordinates: Coordinates | null;
  dropName: string;
  dropAddress: string;
  dropCoordinates: Coordinates | null;
  initialDistanceMeters: number | null;
  initialDurationSeconds: number | null;
  initialRoutePath?: [number, number][];
  statusLabel: string;
}

export function isBackendJourneyUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function extractRouteCoordinates(routeGeoJson: unknown): [number, number][] | undefined {
  if (!routeGeoJson || typeof routeGeoJson !== 'object') {
    return undefined;
  }
  const obj = routeGeoJson as { type?: unknown; coordinates?: unknown };
  if (obj.type !== 'LineString' || !Array.isArray(obj.coordinates)) {
    return undefined;
  }
  const valid: [number, number][] = [];
  for (const pt of obj.coordinates) {
    if (
      Array.isArray(pt) &&
      pt.length >= 2 &&
      typeof pt[0] === 'number' &&
      typeof pt[1] === 'number' &&
      Number.isFinite(pt[0]) &&
      Number.isFinite(pt[1])
    ) {
      valid.push([pt[0], pt[1]]);
    }
  }
  return valid.length >= 2 ? valid : undefined;
}

export function resolveNavigationTrip(params: {
  tripId: string;
  sessionTrip: Trip | null;
  backendJourney: JourneyOfferDto | null;
}): ResolvedNavigationTrip | null {
  const { tripId, sessionTrip, backendJourney } = params;

  if (backendJourney) {
    return {
      mode: 'BACKEND_LIVE',
      displayId: backendJourney.id,
      backendJourneyId: backendJourney.id,
      pickupName: backendJourney.originLabel,
      pickupAddress: backendJourney.originLabel,
      pickupCoordinates: {
        latitude: backendJourney.originLatitude,
        longitude: backendJourney.originLongitude,
      },
      dropName: backendJourney.destinationLabel,
      dropAddress: backendJourney.destinationLabel,
      dropCoordinates: {
        latitude: backendJourney.destinationLatitude,
        longitude: backendJourney.destinationLongitude,
      },
      initialDistanceMeters: backendJourney.routeDistanceMeters,
      initialDurationSeconds: backendJourney.routeDurationSeconds,
      initialRoutePath: extractRouteCoordinates(backendJourney.routeGeoJson),
      statusLabel: backendJourney.status,
    };
  }

  if (sessionTrip) {
    const resolvedUuid = isBackendJourneyUuid(sessionTrip.backendJourneyId)
      ? sessionTrip.backendJourneyId
      : isBackendJourneyUuid(sessionTrip.id)
        ? sessionTrip.id
        : null;

    if (!resolvedUuid) {
      return {
        mode: 'MOCK_PREVIEW',
        displayId: sessionTrip.id,
        backendJourneyId: null,
        pickupName: sessionTrip.pickup.name,
        pickupAddress: sessionTrip.pickup.address,
        pickupCoordinates: sessionTrip.pickup.coordinates ?? null,
        dropName: sessionTrip.drop.name,
        dropAddress: sessionTrip.drop.address,
        dropCoordinates: sessionTrip.drop.coordinates ?? null,
        initialDistanceMeters: null,
        initialDurationSeconds: null,
        statusLabel: 'MOCK_PREVIEW',
      };
    }

    return {
      mode: 'BACKEND_LIVE',
      displayId: tripId,
      backendJourneyId: resolvedUuid,
      pickupName: sessionTrip.pickup.name,
      pickupAddress: sessionTrip.pickup.address,
      pickupCoordinates: sessionTrip.pickup.coordinates ?? null,
      dropName: sessionTrip.drop.name,
      dropAddress: sessionTrip.drop.address,
      dropCoordinates: sessionTrip.drop.coordinates ?? null,
      initialDistanceMeters: null,
      initialDurationSeconds: null,
      statusLabel: sessionTrip.status,
    };
  }

  return null;
}

export function calculateDistanceMeters(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusMeters = 6_371_000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function shouldRefreshReverseGeocode(
  previous: Coordinates | null,
  next: Coordinates,
  thresholdMeters = REVERSE_GEOCODE_MOVE_THRESHOLD_METERS,
): boolean {
  if (!previous) return true;
  return calculateDistanceMeters(previous, next) >= thresholdMeters;
}

export function formatCoordinatesKey(coords: Coordinates): string {
  return `${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`;
}

export function formatAccuracyMeters(accuracyMeters: number): string {
  if (accuracyMeters >= 1000) {
    return `±${Math.round(accuracyMeters).toLocaleString('en-IN')} m (~${(accuracyMeters / 1000).toFixed(1)} km)`;
  }
  return `±${Math.round(accuracyMeters)} m`;
}

export interface GpsStatusView {
  badgeLabel: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  sourceLabel: string;
}

export function getGpsStatusView(
  status: BrowserGeolocationStatus,
  position: ValidatedBrowserPosition | null,
): GpsStatusView {
  switch (status) {
    case 'ACTIVE_ACCURATE':
      return {
        badgeLabel: 'Active & accurate',
        tone: 'success',
        sourceLabel: 'Device GPS / high-accuracy browser geolocation',
      };
    case 'ACTIVE_LOW_ACCURACY':
      return {
        badgeLabel: position?.isNetworkEstimated
          ? 'Active (low accuracy — Wi-Fi/IP estimate)'
          : 'Active (low accuracy)',
        tone: 'warning',
        sourceLabel: position?.isNetworkEstimated
          ? 'Browser network / ISP IP estimate (coarse city-level)'
          : 'Low-accuracy browser Wi-Fi/cell estimate',
      };
    case 'STALE':
      return {
        badgeLabel: 'Stale location',
        tone: 'warning',
        sourceLabel: 'Cached fix expired — awaiting fresh reading',
      };
    case 'PERMISSION_DENIED':
      return {
        badgeLabel: 'Permission denied',
        tone: 'danger',
        sourceLabel: 'Browser geolocation permission blocked',
      };
    case 'TIMEOUT':
      return {
        badgeLabel: 'Location timeout',
        tone: 'warning',
        sourceLabel: 'Timed out waiting for fresh location fix',
      };
    case 'UNAVAILABLE':
      return {
        badgeLabel: 'Location unavailable',
        tone: 'danger',
        sourceLabel: 'No location fix available from browser/device',
      };
    case 'REQUESTING':
    case 'IDLE':
    default:
      return {
        badgeLabel: 'Waiting for fresh fix...',
        tone: 'neutral',
        sourceLabel: 'Requesting fresh browser geolocation',
      };
  }
}

export function evaluateTrackingSyncEligibility(params: {
  backendJourneyId: string | null;
  status: BrowserGeolocationStatus;
  position: ValidatedBrowserPosition | null;
  nowMs: number;
  lastSyncMs: number;
  minIntervalMs?: number;
  maxAcceptableAccuracyMeters?: number;
}):
  | { allowed: true }
  | {
      allowed: false;
      reason:
        | 'MOCK_PREVIEW_ONLY'
        | 'NO_ACTIVE_FIX'
        | 'COARSE_ACCURACY_NOT_SYNCED'
        | 'THROTTLED';
    } {
  if (!params.backendJourneyId) {
    return { allowed: false, reason: 'MOCK_PREVIEW_ONLY' };
  }
  if (
    !params.position ||
    (params.status !== 'ACTIVE_ACCURATE' && params.status !== 'ACTIVE_LOW_ACCURACY')
  ) {
    return { allowed: false, reason: 'NO_ACTIVE_FIX' };
  }
  const maxAccuracy =
    params.maxAcceptableAccuracyMeters ?? MAX_BACKEND_SYNC_ACCURACY_METERS;
  if (params.position.accuracyMeters > maxAccuracy) {
    return { allowed: false, reason: 'COARSE_ACCURACY_NOT_SYNCED' };
  }
  const minInterval = params.minIntervalMs ?? 5_000;
  if (params.nowMs - params.lastSyncMs < minInterval) {
    return { allowed: false, reason: 'THROTTLED' };
  }
  return { allowed: true };
}

export function buildLocationIngestPayload(
  journeyId: string,
  position: ValidatedBrowserPosition,
) {
  return {
    journeyId,
    latitude: position.coordinates.latitude,
    longitude: position.coordinates.longitude,
    accuracyMeters: Math.max(0.5, position.accuracyMeters),
    ...(position.speedKmh !== null ? { speedKmh: position.speedKmh } : {}),
    ...(position.heading !== null ? { heading: position.heading } : {}),
    recordedAt: position.recordedAtIso,
  };
}
