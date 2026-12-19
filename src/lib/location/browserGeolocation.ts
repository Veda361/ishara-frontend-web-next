import type { Coordinates } from '@ishaara/shared-types';

export type BrowserGeolocationStatus =
  | 'IDLE'
  | 'REQUESTING'
  | 'ACTIVE_ACCURATE'
  | 'ACTIVE_LOW_ACCURACY'
  | 'STALE'
  | 'PERMISSION_DENIED'
  | 'TIMEOUT'
  | 'UNAVAILABLE';

export type LocationQualityTier = 'ACCURATE' | 'LOW_ACCURACY' | 'NETWORK_ESTIMATE';

export type LocationSourceKind =
  | 'DEVICE_GPS_OR_HIGH_ACCURACY'
  | 'BROWSER_LOW_ACCURACY_WIFI_OR_IP';

export interface GeolocationThresholds {
  /** Fixes with accuracyMeters <= accurateMaxMeters are classified ACTIVE_ACCURATE (default: 100m). */
  accurateMaxMeters: number;
  /** Fixes above networkEstimateMinMeters are tagged as probable IP/Wi-Fi coarse estimates (default: 1000m). */
  networkEstimateMinMeters: number;
  /** Maximum age of position.timestamp before rejecting a fix as STALE (default: 30_000ms). */
  maxStaleMs: number;
  /** Maximum allowed positive clock skew for position.timestamp (default: 60_000ms). */
  maxFutureDriftMs: number;
  /** Geolocation API timeoutMs (default: 12_000ms). */
  timeoutMs: number;
  /** Browser GeolocationPositionOptions.maximumAge; defaults to 0 so fresh fixes are required. */
  maximumAgeMs: number;
}

export const DEFAULT_GEOLOCATION_THRESHOLDS: Readonly<GeolocationThresholds> = {
  accurateMaxMeters: 100,
  networkEstimateMinMeters: 1000,
  maxStaleMs: 30_000,
  maxFutureDriftMs: 60_000,
  timeoutMs: 12_000,
  maximumAgeMs: 0,
};

export interface ValidatedBrowserPosition {
  coordinates: Coordinates;
  accuracyMeters: number;
  speedKmh: number | null;
  heading: number | null;
  timestampMs: number;
  recordedAtIso: string;
  status: 'ACTIVE_ACCURATE' | 'ACTIVE_LOW_ACCURACY';
  quality: LocationQualityTier;
  source: LocationSourceKind;
  isLowAccuracy: boolean;
  isNetworkEstimated: boolean;
}

export interface RejectedBrowserPosition {
  ok: false;
  status: 'STALE' | 'UNAVAILABLE';
  reason: string;
}

export interface AcceptedBrowserPosition {
  ok: true;
  value: ValidatedBrowserPosition;
}

export type GeolocationEvaluationResult =
  | AcceptedBrowserPosition
  | RejectedBrowserPosition;

export interface RawGeolocationPositionLike {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
    speed?: number | null;
    heading?: number | null;
  };
  timestamp: number;
}

export interface RawGeolocationErrorLike {
  code: number;
  message?: string;
}

export function resolveGeolocationThresholds(
  overrides?: Partial<GeolocationThresholds>,
): GeolocationThresholds {
  return {
    accurateMaxMeters:
      overrides?.accurateMaxMeters ?? DEFAULT_GEOLOCATION_THRESHOLDS.accurateMaxMeters,
    networkEstimateMinMeters:
      overrides?.networkEstimateMinMeters ??
      DEFAULT_GEOLOCATION_THRESHOLDS.networkEstimateMinMeters,
    maxStaleMs: overrides?.maxStaleMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.maxStaleMs,
    maxFutureDriftMs:
      overrides?.maxFutureDriftMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.maxFutureDriftMs,
    timeoutMs: overrides?.timeoutMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.timeoutMs,
    maximumAgeMs: overrides?.maximumAgeMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.maximumAgeMs,
  };
}

export function isValidGpsCoordinates(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return false;
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return false;
  }
  if (latitude === 0 && longitude === 0) {
    return false;
  }
  return true;
}

export function evaluateGeolocationPosition(
  position: RawGeolocationPositionLike,
  options?: Partial<GeolocationThresholds> & { nowMs?: number },
): GeolocationEvaluationResult {
  const thresholds = resolveGeolocationThresholds(options);
  const nowMs = options?.nowMs ?? Date.now();
  const { latitude, longitude, accuracy, speed, heading } = position.coords;

  if (!isValidGpsCoordinates(latitude, longitude)) {
    return {
      ok: false,
      status: 'UNAVAILABLE',
      reason: 'Browser returned invalid or out-of-range coordinates.',
    };
  }

  if (!Number.isFinite(accuracy) || accuracy <= 0) {
    return {
      ok: false,
      status: 'UNAVAILABLE',
      reason: 'Browser location fix is missing valid accuracy metadata.',
    };
  }

  if (!Number.isFinite(position.timestamp) || position.timestamp <= 0) {
    return {
      ok: false,
      status: 'STALE',
      reason: 'Browser location fix is missing a valid timestamp.',
    };
  }

  const ageMs = nowMs - position.timestamp;
  if (ageMs > thresholds.maxStaleMs) {
    return {
      ok: false,
      status: 'STALE',
      reason: `Cached browser location is stale (${Math.round(ageMs / 1000)}s old). Requesting a fresh fix.`,
    };
  }

  if (ageMs < -thresholds.maxFutureDriftMs) {
    return {
      ok: false,
      status: 'STALE',
      reason: 'Browser location timestamp is ahead of system clock.',
    };
  }

  const isLowAccuracy = accuracy > thresholds.accurateMaxMeters;
  const isNetworkEstimated = accuracy > thresholds.networkEstimateMinMeters;
  const status: ValidatedBrowserPosition['status'] = isLowAccuracy
    ? 'ACTIVE_LOW_ACCURACY'
    : 'ACTIVE_ACCURATE';
  const quality: LocationQualityTier = isNetworkEstimated
    ? 'NETWORK_ESTIMATE'
    : isLowAccuracy
      ? 'LOW_ACCURACY'
      : 'ACCURATE';
  const source: LocationSourceKind = isLowAccuracy
    ? 'BROWSER_LOW_ACCURACY_WIFI_OR_IP'
    : 'DEVICE_GPS_OR_HIGH_ACCURACY';

  const speedKmh =
    typeof speed === 'number' && Number.isFinite(speed) && speed >= 0
      ? Number((speed * 3.6).toFixed(1))
      : null;
  const normalizedHeading =
    typeof heading === 'number' &&
    Number.isFinite(heading) &&
    heading >= 0 &&
    heading <= 360
      ? heading
      : null;

  return {
    ok: true,
    value: {
      coordinates: { latitude, longitude },
      accuracyMeters: Math.round(accuracy * 10) / 10,
      speedKmh,
      heading: normalizedHeading,
      timestampMs: position.timestamp,
      recordedAtIso: new Date(position.timestamp).toISOString(),
      status,
      quality,
      source,
      isLowAccuracy,
      isNetworkEstimated,
    },
  };
}

export function mapGeolocationError(error: RawGeolocationErrorLike): {
  status: 'PERMISSION_DENIED' | 'TIMEOUT' | 'UNAVAILABLE';
  message: string;
} {
  // W3C GeolocationPositionError codes: 1 = PERMISSION_DENIED, 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT
  if (error.code === 1) {
    return {
      status: 'PERMISSION_DENIED',
      message:
        'Location permission was denied. Enable browser location access or enter your location manually.',
    };
  }
  if (error.code === 3) {
    return {
      status: 'TIMEOUT',
      message:
        'Location request timed out before a fresh GPS/network fix could be acquired.',
    };
  }
  return {
    status: 'UNAVAILABLE',
    message:
      'Device location is currently unavailable. On desktop browsers without GPS hardware, network location services may be disabled or unreachable.',
  };
}

export const DESKTOP_ACCURACY_DISCLAIMER =
  'On desktop/laptop devices without dedicated GPS hardware, the browser estimates location from Wi-Fi or your ISP IP address, which can place you in another city (such as your ISP hub).';

export type FreshPositionResult =
  | { ok: true; position: ValidatedBrowserPosition }
  | {
      ok: false;
      status: 'PERMISSION_DENIED' | 'TIMEOUT' | 'UNAVAILABLE' | 'STALE';
      message: string;
    };

export async function requestFreshBrowserPosition(
  options?: Partial<GeolocationThresholds>,
): Promise<FreshPositionResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {
      ok: false,
      status: 'UNAVAILABLE',
      message: 'Browser geolocation API is not supported on this device.',
    };
  }

  const thresholds = resolveGeolocationThresholds(options);

  return new Promise<FreshPositionResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (raw) => {
        const evaluated = evaluateGeolocationPosition(raw, thresholds);
        if (!evaluated.ok) {
          resolve({
            ok: false,
            status: evaluated.status,
            message: evaluated.reason,
          });
          return;
        }
        resolve({ ok: true, position: evaluated.value });
      },
      (geoErr) => {
        const mapped = mapGeolocationError(geoErr);
        resolve({
          ok: false,
          status: mapped.status,
          message: mapped.message,
        });
      },
      {
        enableHighAccuracy: true,
        maximumAge: thresholds.maximumAgeMs,
        timeout: thresholds.timeoutMs,
      },
    );
  });
}

export interface BrowserPositionWatcherCallbacks {
  onPosition: (position: ValidatedBrowserPosition) => void;
  onError: (failure: {
    status: 'PERMISSION_DENIED' | 'TIMEOUT' | 'UNAVAILABLE' | 'STALE';
    message: string;
  }) => void;
  thresholds?: Partial<GeolocationThresholds>;
}

export function startBrowserPositionWatch(
  callbacks: BrowserPositionWatcherCallbacks,
): { stop: () => void } {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    callbacks.onError({
      status: 'UNAVAILABLE',
      message: 'Browser geolocation API is not supported on this device.',
    });
    return { stop: () => undefined };
  }

  const thresholds = resolveGeolocationThresholds(callbacks.thresholds);
  let active = true;

  const watchId = navigator.geolocation.watchPosition(
    (raw) => {
      if (!active) return;
      const evaluated = evaluateGeolocationPosition(raw, thresholds);
      if (!evaluated.ok) {
        callbacks.onError({
          status: evaluated.status,
          message: evaluated.reason,
        });
        return;
      }
      callbacks.onPosition(evaluated.value);
    },
    (geoErr) => {
      if (!active) return;
      callbacks.onError(mapGeolocationError(geoErr));
    },
    {
      enableHighAccuracy: true,
      maximumAge: thresholds.maximumAgeMs,
      timeout: thresholds.timeoutMs,
    },
  );

  return {
    stop: () => {
      if (!active) return;
      active = false;
      navigator.geolocation.clearWatch(watchId);
    },
  };
}

