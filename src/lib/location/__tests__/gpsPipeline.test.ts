import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildDriverSosTriggerPayload,
  buildSosLocationStateFromFix,
  createUnavailableSosLocationState,
} from '@/features/driver-ops/utils/sosLocation';
import {
  buildLocationIngestPayload,
  evaluateTrackingSyncEligibility,
  getGpsStatusView,
  resolveNavigationTrip,
  shouldRefreshReverseGeocode,
} from '@/features/trips/utils/navigationTelemetry';
import {
  DEFAULT_GEOLOCATION_THRESHOLDS,
  evaluateGeolocationPosition,
  requestFreshBrowserPosition,
  startBrowserPositionWatch,
} from '../browserGeolocation';

describe('GPS Accuracy & Live Tracking Pipeline', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('classifies accurate high-precision fix (<= 100m) as ACTIVE_ACCURATE', () => {
    const now = 1_766_120_000_000;
    const res = evaluateGeolocationPosition(
      {
        coords: {
          latitude: 25.4484,
          longitude: 78.5685,
          accuracy: 14,
          speed: 8.5,
          heading: 90,
        },
        timestamp: now - 1000,
      },
      { nowMs: now },
    );

    expect(res.ok).toBe(true);
    if (!res.ok) throw new Error('Expected valid accurate fix');

    expect(res.value.status).toBe('ACTIVE_ACCURATE');
    expect(res.value.quality).toBe('ACCURATE');
    expect(res.value.isLowAccuracy).toBe(false);
    expect(res.value.isNetworkEstimated).toBe(false);
    expect(res.value.accuracyMeters).toBe(14);
    expect(res.value.speedKmh).toBe(30.6);

    const view = getGpsStatusView(res.value.status, res.value);
    expect(view.badgeLabel).toBe('Active & accurate');
    expect(view.tone).toBe('success');
  });

  it('flags coarse IP/Wi-Fi fixes (e.g. Varanasi ISP location) as low accuracy and blocks dispatch sync', () => {
    const now = 1_766_120_000_000;
    const res = evaluateGeolocationPosition(
      {
        coords: {
          latitude: 25.315,
          longitude: 83.0058,
          accuracy: 4200,
        },
        timestamp: now - 500,
      },
      { nowMs: now },
    );

    expect(res.ok).toBe(true);
    if (!res.ok) throw new Error('Expected low accuracy classification');

    expect(res.value.status).toBe('ACTIVE_LOW_ACCURACY');
    expect(res.value.quality).toBe('NETWORK_ESTIMATE');
    expect(res.value.isLowAccuracy).toBe(true);
    expect(res.value.isNetworkEstimated).toBe(true);

    const view = getGpsStatusView(res.value.status, res.value);
    expect(view.badgeLabel).toContain('low accuracy');
    expect(view.tone).toBe('warning');

    const syncDecision = evaluateTrackingSyncEligibility({
      backendJourneyId: '11111111-1111-4111-8111-111111111111',
      status: res.value.status,
      position: res.value,
      nowMs: now,
      lastSyncMs: 0,
    });
    expect(syncDecision).toEqual({
      allowed: false,
      reason: 'COARSE_ACCURACY_NOT_SYNCED',
    });
  });

  it('rejects stale timestamps, future drift, null island (0,0), out-of-range coords, and missing accuracy', () => {
    const now = 1_766_120_000_000;

    const stale = evaluateGeolocationPosition(
      {
        coords: { latitude: 25.4484, longitude: 78.5685, accuracy: 12 },
        timestamp: now - (DEFAULT_GEOLOCATION_THRESHOLDS.maxStaleMs + 5_000),
      },
      { nowMs: now },
    );
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.status).toBe('STALE');

    const future = evaluateGeolocationPosition(
      {
        coords: { latitude: 25.4484, longitude: 78.5685, accuracy: 12 },
        timestamp: now + DEFAULT_GEOLOCATION_THRESHOLDS.maxFutureDriftMs + 10_000,
      },
      { nowMs: now },
    );
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.status).toBe('STALE');

    const nullIsland = evaluateGeolocationPosition(
      {
        coords: { latitude: 0, longitude: 0, accuracy: 10 },
        timestamp: now,
      },
      { nowMs: now },
    );
    expect(nullIsland.ok).toBe(false);
    if (!nullIsland.ok) expect(nullIsland.status).toBe('UNAVAILABLE');

    const invalidLat = evaluateGeolocationPosition(
      {
        coords: { latitude: 95, longitude: 78.5, accuracy: 10 },
        timestamp: now,
      },
      { nowMs: now },
    );
    expect(invalidLat.ok).toBe(false);

    const zeroAccuracy = evaluateGeolocationPosition(
      {
        coords: { latitude: 25.4484, longitude: 78.5685, accuracy: 0 },
        timestamp: now,
      },
      { nowMs: now },
    );
    expect(zeroAccuracy.ok).toBe(false);
  });

  it('handles permission denied, timeout, unavailable, and never substitutes Varanasi or Jhansi fallbacks', async () => {
    const mockErrorCases = [
      { code: 1, expectedStatus: 'PERMISSION_DENIED' },
      { code: 3, expectedStatus: 'TIMEOUT' },
      { code: 2, expectedStatus: 'UNAVAILABLE' },
    ] as const;

    for (const tc of mockErrorCases) {
      let capturedOptions: PositionOptions | undefined;
      vi.stubGlobal('navigator', {
        geolocation: {
          getCurrentPosition: (
            _ok: PositionCallback,
            err: PositionErrorCallback,
            options?: PositionOptions,
          ) => {
            capturedOptions = options;
            err({
              code: tc.code,
              message: 'geo error',
              PERMISSION_DENIED: 1,
              POSITION_UNAVAILABLE: 2,
              TIMEOUT: 3,
            });
          },
        },
      });

      const result = await requestFreshBrowserPosition();
      expect(capturedOptions).toMatchObject({
        enableHighAccuracy: true,
        maximumAge: 0,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.status).toBe(tc.expectedStatus);
        expect(result.message).not.toContain('25.315');
        expect(result.message).not.toContain('83.005');
        expect(result.message).not.toContain('Varanasi');
        expect(result.message).not.toContain('Beniya');
      }
    }

    vi.stubGlobal('navigator', {});
    const unsupported = await requestFreshBrowserPosition();
    expect(unsupported).toMatchObject({ ok: false, status: 'UNAVAILABLE' });
  });

  it('transitions watcher cleanly from coarse estimate to fresh accurate fix and clears watch on stop', () => {
    const callbacks: { onSuccess?: PositionCallback } = {};
    const clearWatchSpy = vi.fn();
    let watchOptions: PositionOptions | undefined;

    vi.stubGlobal('navigator', {
      geolocation: {
        watchPosition: (
          ok: PositionCallback,
          _err: PositionErrorCallback,
          options?: PositionOptions,
        ) => {
          callbacks.onSuccess = ok;
          watchOptions = options;
          return 42;
        },
        clearWatch: clearWatchSpy,
      },
    });

    const receivedStatuses: string[] = [];
    const watcher = startBrowserPositionWatch({
      onPosition: (pos) => receivedStatuses.push(pos.status),
      onError: (err) => receivedStatuses.push(err.status),
    });

    expect(watchOptions).toMatchObject({
      enableHighAccuracy: true,
      maximumAge: 0,
    });

    const now = Date.now();
    // Initial coarse network fix
    callbacks.onSuccess?.({
      coords: {
        latitude: 25.315,
        longitude: 83.0058,
        accuracy: 3800,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      },
      timestamp: now,
      toJSON: () => ({}),
    });

    // Subsequent high-accuracy fix
    callbacks.onSuccess?.({
      coords: {
        latitude: 25.4484,
        longitude: 78.5685,
        accuracy: 12,
        altitude: null,
        altitudeAccuracy: null,
        heading: 180,
        speed: 6,
        toJSON: () => ({}),
      },
      timestamp: now + 1000,
      toJSON: () => ({}),
    });

    expect(receivedStatuses).toEqual(['ACTIVE_LOW_ACCURACY', 'ACTIVE_ACCURATE']);
    watcher.stop();
    expect(clearWatchSpy).toHaveBeenCalledWith(42);
  });

  it('distinguishes real backend journey UUID tracking from TRP-* session mock disclosure', () => {
    const mockTrip = resolveNavigationTrip({
      tripId: 'TRP-6810',
      backendJourney: null,
      sessionTrip: {
        id: 'TRP-6810',
        driverId: 'drv-1',
        driverName: 'Driver',
        driverType: 'INDIVIDUAL',
        vehicleLabel: 'Shuttle',
        pickup: { name: 'Jhansi', address: 'Unnao Gate' },
        drop: { name: 'Station', address: 'Jhansi Junction' },
        departureDate: '2026-12-19',
        departureTime: '08:00',
        passengerCategory: 'GENERAL',
        routePreference: 'AUTO',
        estimatedDistanceKm: '4 km',
        instructions: '',
        status: 'READY',
        sourceMode: 'MANUAL',
        createdAt: '2026-12-19T00:00:00.000Z',
        isMockTrip: true,
      },
    });
    expect(mockTrip?.mode).toBe('MOCK_PREVIEW');
    expect(mockTrip?.backendJourneyId).toBeNull();

    const mockSync = evaluateTrackingSyncEligibility({
      backendJourneyId: mockTrip?.backendJourneyId ?? null,
      status: 'ACTIVE_ACCURATE',
      position: {
        coordinates: { latitude: 25.4484, longitude: 78.5685 },
        accuracyMeters: 10,
        speedKmh: 20,
        heading: 90,
        timestampMs: Date.now(),
        recordedAtIso: new Date().toISOString(),
        status: 'ACTIVE_ACCURATE',
        quality: 'ACCURATE',
        source: 'DEVICE_GPS_OR_HIGH_ACCURACY',
        isLowAccuracy: false,
        isNetworkEstimated: false,
      },
      nowMs: Date.now(),
      lastSyncMs: 0,
    });
    expect(mockSync).toEqual({ allowed: false, reason: 'MOCK_PREVIEW_ONLY' });

    const realJourneyUuid = '11111111-1111-4111-8111-111111111111';
    const liveTrip = resolveNavigationTrip({
      tripId: realJourneyUuid,
      sessionTrip: null,
      backendJourney: {
        id: realJourneyUuid,
        driverProfileId: 'drv-uuid',
        agencyId: null,
        vehicleId: 'veh-uuid',
        providerType: 'INDIVIDUAL',
        originLabel: 'Unnao Gate, Jhansi',
        originLatitude: 25.4484,
        originLongitude: 78.5685,
        destinationLabel: 'Jhansi Junction',
        destinationLatitude: 25.4358,
        destinationLongitude: 78.5542,
        routeGeoJson: null,
        routePolyline: null,
        routeDistanceMeters: 3200,
        routeDurationSeconds: 600,
        routingProviderName: 'google',
        departureTime: '2026-12-19T08:00:00.000Z',
        estimatedArrivalTime: null,
        totalVehicleCapacity: 4,
        publishedSeats: 3,
        reservedSeats: 0,
        availableSeats: 3,
        farePerSeatMinor: 5000,
        currency: 'INR',
        maxDetourMeters: 1000,
        maxDetourSeconds: 300,
        pickupFlexibilityMeters: 500,
        dropoffFlexibilityMeters: 500,
        status: 'PUBLISHED',
        publishedAt: '2026-12-19T07:00:00.000Z',
        cancelledAt: null,
        expiredAt: null,
        cancellationReason: null,
        createdAt: '2026-12-19T07:00:00.000Z',
        updatedAt: '2026-12-19T07:00:00.000Z',
      },
    });
    expect(liveTrip?.mode).toBe('BACKEND_LIVE');
    expect(liveTrip?.backendJourneyId).toBe(realJourneyUuid);

    const fixNow = Date.now();
    const pos = {
      coordinates: { latitude: 25.4484, longitude: 78.5685 },
      accuracyMeters: 12,
      speedKmh: 25,
      heading: 120,
      timestampMs: fixNow,
      recordedAtIso: new Date(fixNow).toISOString(),
      status: 'ACTIVE_ACCURATE' as const,
      quality: 'ACCURATE' as const,
      source: 'DEVICE_GPS_OR_HIGH_ACCURACY' as const,
      isLowAccuracy: false,
      isNetworkEstimated: false,
    };
    expect(
      evaluateTrackingSyncEligibility({
        backendJourneyId: realJourneyUuid,
        status: 'ACTIVE_ACCURATE',
        position: pos,
        nowMs: fixNow,
        lastSyncMs: 0,
      }),
    ).toEqual({ allowed: true });

    const payload = buildLocationIngestPayload(realJourneyUuid, pos);
    expect(payload.accuracyMeters).toBe(12);
    expect(payload.latitude).toBe(25.4484);
  });

  it('triggers fresh reverse geocode when coordinates move and blocks stale cached addresses', () => {
    expect(
      shouldRefreshReverseGeocode(
        { latitude: 25.315, longitude: 83.0058 },
        { latitude: 25.4484, longitude: 78.5685 },
      ),
    ).toBe(true);

    expect(
      shouldRefreshReverseGeocode(
        { latitude: 25.4484, longitude: 78.5685 },
        { latitude: 25.44841, longitude: 78.56851 },
      ),
    ).toBe(false);
  });

  it('keeps Driver SOS non-blocking without geolocation and never falls back to demo Jhansi or Varanasi coordinates', () => {
    const unavailable = createUnavailableSosLocationState(
      'PERMISSION_DENIED',
      'Location permission was denied.',
    );
    expect(unavailable.source).toBe('UNAVAILABLE');
    expect(unavailable.coordinates).toBeNull();
    expect(unavailable.label).not.toContain('Bundelkhand');
    expect(unavailable.label).not.toContain('Varanasi');

    const payloadWithoutGeo = buildDriverSosTriggerPayload(unavailable, 'OTHER');
    expect(payloadWithoutGeo.coordinates).toBeUndefined();
    expect(payloadWithoutGeo.description).toContain('without precise GPS coordinates');

    const validState = buildSosLocationStateFromFix(
      {
        coordinates: { latitude: 25.4484, longitude: 78.5685 },
        accuracyMeters: 15,
        speedKmh: null,
        heading: null,
        timestampMs: Date.now(),
        recordedAtIso: new Date().toISOString(),
        status: 'ACTIVE_ACCURATE',
        quality: 'ACCURATE',
        source: 'DEVICE_GPS_OR_HIGH_ACCURACY',
        isLowAccuracy: false,
        isNetworkEstimated: false,
      },
      'Ekta Colony, Unnao Gate, Jhansi',
    );
    const payloadWithGeo = buildDriverSosTriggerPayload(validState, 'SECURITY_THREAT');
    expect(payloadWithGeo.coordinates).toEqual({
      latitude: 25.4484,
      longitude: 78.5685,
      accuracyMeters: 15,
    });
  });
});
