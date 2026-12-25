import type { Coordinates, SosIncidentType } from '@ishaara/shared-types';
import {
  type BrowserGeolocationStatus,
  DESKTOP_ACCURACY_DISCLAIMER,
  isValidGpsCoordinates,
  type ValidatedBrowserPosition,
} from '@/lib/location/browserGeolocation';

export interface DriverSosLocationState {
  label: string;
  source: 'BROWSER_GEO' | 'UNAVAILABLE';
  status: BrowserGeolocationStatus;
  note: string;
  coordinates: Coordinates | null;
  accuracyMeters: number | null;
}

export function createUnavailableSosLocationState(
  status: BrowserGeolocationStatus = 'IDLE',
  reason?: string,
): DriverSosLocationState {
  return {
    label: 'Precise location unavailable',
    source: 'UNAVAILABLE',
    status,
    note: reason
      ? `${reason} SOS can still be triggered without attached coordinates.`
      : 'Device location has not been captured yet. Emergency SOS submission remains available without attached GPS coordinates.',
    coordinates: null,
    accuracyMeters: null,
  };
}

export function buildSosLocationStateFromFix(
  fix: ValidatedBrowserPosition,
  reverseGeocodedAddress?: string | null,
): DriverSosLocationState {
  const lat = fix.coordinates.latitude.toFixed(5);
  const lng = fix.coordinates.longitude.toFixed(5);
  const acc = Math.round(fix.accuracyMeters);

  let label = fix.isLowAccuracy
    ? `Approximate location (${lat}, ${lng}, ±${acc} m)`
    : `Fresh device location (${lat}, ${lng}, ±${acc} m)`;

  if (reverseGeocodedAddress) {
    label = fix.isLowAccuracy
      ? `${reverseGeocodedAddress} (Approximate location — ±${acc} m)`
      : `${reverseGeocodedAddress} (±${acc} m)`;
  }

  return {
    label,
    source: 'BROWSER_GEO',
    status: fix.status,
    note:
      fix.isNetworkEstimated || fix.deviceProfile.environment === 'DESKTOP_OR_LAPTOP'
        ? DESKTOP_ACCURACY_DISCLAIMER
        : fix.isLowAccuracy
          ? `Low-accuracy fix (±${acc} m). Coordinates are approximate.`
          : `Fresh high-accuracy device fix (±${acc} m). Verify street address matches your surroundings.`,
    coordinates: fix.coordinates,
    accuracyMeters: fix.accuracyMeters,
  };
}

export function buildDriverSosTriggerPayload(
  locationState: DriverSosLocationState,
  incidentType: SosIncidentType = 'OTHER',
) {
  const hasValidAttachedCoords =
    locationState.source === 'BROWSER_GEO' &&
    locationState.coordinates !== null &&
    isValidGpsCoordinates(
      locationState.coordinates.latitude,
      locationState.coordinates.longitude,
    ) &&
    locationState.accuracyMeters !== null &&
    Number.isFinite(locationState.accuracyMeters) &&
    locationState.accuracyMeters <= 10_000;

  return {
    incidentType,
    description: hasValidAttachedCoords
      ? `Driver SOS triggered with device coordinates (${locationState.label}).`
      : 'Driver SOS triggered without precise GPS coordinates (browser geolocation unavailable).',
    ...(hasValidAttachedCoords &&
    locationState.coordinates &&
    locationState.accuracyMeters !== null
      ? {
          coordinates: {
            latitude: locationState.coordinates.latitude,
            longitude: locationState.coordinates.longitude,
            accuracyMeters: Math.max(0.5, locationState.accuracyMeters),
          },
        }
      : {}),
  };
}

