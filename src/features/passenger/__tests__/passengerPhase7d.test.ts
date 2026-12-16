import { IshaaraApiError } from '@ishaara/api-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { webApiClient } from '@/lib/api-client';
import { CAMPUS_STOPS, DEFAULT_SEARCH_QUERY } from '../data/campusCatalog';
import {
  filterAndSortRides,
  mapBookingDtoToPassengerBooking,
  mapSosIncidentToSession,
  passengerService,
  resolveSafePassengerRoute,
  validateSearchQuery,
} from '../services/passengerService';
import {
  enableAndRegisterWebPush,
  isWebPushBrowserSupported,
} from '../services/pushNotifications';

describe('Phase 7D Passenger Live Backend Service & Security', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires distinct pickup and destination stops and coordinate-backed catalog entries', () => {
    expect(CAMPUS_STOPS.every((s) => typeof s.latitude === 'number' && typeof s.longitude === 'number')).toBe(
      true,
    );
    expect(validateSearchQuery(DEFAULT_SEARCH_QUERY)).toBeNull();
    expect(
      validateSearchQuery({
        ...DEFAULT_SEARCH_QUERY,
        destinationId: DEFAULT_SEARCH_QUERY.pickupId,
        destinationName: DEFAULT_SEARCH_QUERY.pickupName,
      }),
    ).toContain('cannot be the same');
  });

  it('searches unified individual and agency journeys via POST /journeys/search without mock fallback', async () => {
    const searchSpy = vi.spyOn(webApiClient.journeys, 'search').mockResolvedValueOnce({
      items: [
        {
          journeyId: 'j-ind-1',
          providerType: 'INDIVIDUAL',
          driverDisplayName: 'Vikram Singh',
          agencyDisplayName: null,
          vehicle: { category: 'SEDAN', manufacturer: 'Maruti', model: 'Dzire' },
          route: {
            originLabel: 'SRGI Gate 1',
            destinationLabel: 'BHU Gate',
            distanceMeters: 6200,
            durationSeconds: 1080,
            geometry: null,
            routingProviderName: 'mock-dev',
          },
          schedule: {
            departureTime: new Date(Date.now() + 20 * 60_000).toISOString(),
            estimatedArrivalTime: new Date(Date.now() + 38 * 60_000).toISOString(),
            departureDeltaMinutes: 5,
          },
          seats: { availableSeats: 3, publishedSeats: 4 },
          fare: { perSeatMinor: 4000, currency: 'INR' },
          matching: {
            compatibilityTier: 'EXACT_ROUTE_MATCH',
            pickupCorridorDistanceMeters: 80,
            dropoffCorridorDistanceMeters: 120,
            estimatedAdditionalDistanceMeters: 200,
            estimatedAdditionalDurationSeconds: 90,
            score: 95,
            scoreBreakdown: {
              corridorProximityScore: 25,
              detourDistanceScore: 20,
              detourTimeScore: 20,
              departureCompatibilityScore: 15,
              fareScore: 10,
              seatAvailabilityScore: 5,
              totalScore: 95,
            },
          },
        },
        {
          journeyId: 'j-ag-2',
          providerType: 'AGENCY',
          driverDisplayName: 'Ramesh Verma',
          agencyDisplayName: 'Bundelkhand Shuttle',
          vehicle: { category: 'MINIBUS', manufacturer: 'Force', model: 'Traveller' },
          route: {
            originLabel: 'SRGI Campus',
            destinationLabel: 'BHU Gate',
            distanceMeters: 7400,
            durationSeconds: 1200,
            geometry: null,
            routingProviderName: 'mock-dev',
          },
          schedule: {
            departureTime: new Date(Date.now() + 30 * 60_000).toISOString(),
            estimatedArrivalTime: new Date(Date.now() + 50 * 60_000).toISOString(),
            departureDeltaMinutes: 10,
          },
          seats: { availableSeats: 10, publishedSeats: 20 },
          fare: { perSeatMinor: 2500, currency: 'INR' },
          matching: {
            compatibilityTier: 'COMPATIBLE_ROUTE',
            pickupCorridorDistanceMeters: 140,
            dropoffCorridorDistanceMeters: 160,
            estimatedAdditionalDistanceMeters: 300,
            estimatedAdditionalDurationSeconds: 120,
            score: 88,
            scoreBreakdown: {
              corridorProximityScore: 22,
              detourDistanceScore: 18,
              detourTimeScore: 18,
              departureCompatibilityScore: 13,
              fareScore: 12,
              seatAvailabilityScore: 5,
              totalScore: 88,
            },
          },
        },
      ],
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
      meta: {},
    });

    const result = await passengerService.searchAvailableRides(DEFAULT_SEARCH_QUERY);
    expect(searchSpy).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(true);
    expect(result.authoritativeSource).toBe('BACKEND_API');
    expect(result.rides).toHaveLength(2);
    expect(result.rides[0]?.providerType).toBe('INDIVIDUAL');
    expect(result.rides[1]?.providerType).toBe('AGENCY');
    expect(filterAndSortRides(result.rides, 'AGENCY', 'LOWEST_FARE')).toHaveLength(1);

    // Failures must surface cleanly and never inject fake rides
    vi.spyOn(webApiClient.journeys, 'search').mockRejectedValueOnce(
      new IshaaraApiError({
        status: 503,
        code: 'ROUTING_UNAVAILABLE',
        message: 'Routing provider disabled in production',
      }),
    );
    const failed = await passengerService.searchAvailableRides(DEFAULT_SEARCH_QUERY);
    expect(failed.ok).toBe(false);
    expect(failed.errorKind).toBe('ROUTING_UNAVAILABLE');
    expect(failed.rides).toHaveLength(0);
  });

  it('maps authoritative BookingDto states and handles payment verification & failure states without synthetic capture', async () => {
    const mappedAccepted = mapBookingDtoToPassengerBooking({
      id: 'bk-1',
      journeyId: 'j-1',
      passengerUserId: 'u-1',
      agencyId: null,
      seatsRequested: 2,
      farePerSeatMinor: 4000,
      subtotalMinor: 8000,
      platformFeeMinor: 400,
      totalAmountMinor: 8400,
      currency: 'INR',
      pickupLabel: 'SRGI Gate 1',
      pickupLatitude: 25.4908,
      pickupLongitude: 78.5776,
      dropoffLabel: 'BHU Gate',
      dropoffLatitude: 25.4358,
      dropoffLongitude: 78.5542,
      status: 'ACCEPTED',
      expiresAt: '2026-12-13T10:00:00.000Z',
      acceptedAt: '2026-12-13T09:05:00.000Z',
      confirmedAt: null,
      rejectedAt: null,
      rejectionReason: null,
      cancelledAt: null,
      cancelledByRole: null,
      cancellationReason: null,
      completedAt: null,
      createdAt: '2026-12-13T09:00:00.000Z',
      updatedAt: '2026-12-13T09:05:00.000Z',
      seatReservation: {
        id: 'sr-1',
        seatsCount: 2,
        status: 'HELD',
        expiresAt: '2026-12-13T10:00:00.000Z',
        confirmedAt: null,
        releasedAt: null,
        releaseReason: null,
      },
      latestPayment: null,
      latestRefund: null,
    });

    expect(mappedAccepted.backendStatus).toBe('ACCEPTED');
    expect(mappedAccepted.paymentStatus).toBe('UNPAID');
    expect(mappedAccepted.fareBreakdown.totalInr).toBe(84);

    vi.spyOn(webApiClient.payments, 'verify').mockRejectedValueOnce(
      new IshaaraApiError({
        status: 401,
        code: 'INVALID_PAYMENT_SIGNATURE',
        message: 'Signature mismatch',
      }),
    );

    const verifyFail = await passengerService.verifyRazorpayPayment({
      paymentId: 'pay-1',
      providerOrderId: 'order_123',
      providerPaymentId: 'pay_123',
      signature: 'tampered',
    });
    expect(verifyFail.ok).toBe(false);
    expect(verifyFail.status).toBe('FAILED');
    expect(verifyFail.errorCode).toBe('INVALID_PAYMENT_SIGNATURE');
  });

  it('preserves SOS non-dispatch disclosure when backend sets externalPoliceDispatched: false', async () => {
    const incident = {
      id: 'sos-1',
      triggeredByUserId: 'u-1',
      bookingId: 'bk-1',
      journeyId: 'j-1',
      agencyId: null,
      incidentType: 'SECURITY_THREAT' as const,
      status: 'OPEN' as const,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      description: 'Route deviated unexpectedly',
      acknowledgedByUserId: null,
      acknowledgedAt: null,
      escalatedAt: null,
      escalationCount: 0,
      assignedToUserId: null,
      resolvedByUserId: null,
      resolvedAt: null,
      closedAt: null,
      resolutionNotes: null,
      emergencyContactsNotified: {
        preferenceContactsCount: 2,
        hasPassengerEmergencyContact: true,
        externalPoliceDispatched: false,
      },
      createdAt: '2026-12-13T09:10:00.000Z',
      updatedAt: '2026-12-13T09:10:00.000Z',
    };

    vi.spyOn(webApiClient.sos, 'trigger').mockResolvedValueOnce(incident);

    const sosResult = await passengerService.triggerSos({
      bookingId: 'bk-1',
      journeyId: 'j-1',
      description: 'Route deviated unexpectedly',
    });
    expect(sosResult.ok).toBe(true);
    const session = mapSosIncidentToSession(sosResult.incident!);
    expect(session.externalPoliceDispatched).toBe(false);
    expect(session.emergencyContactsCount).toBe(2);
    expect(session.locationSource).toBe('UNAVAILABLE');
  });

  it('blocks unsafe deep links in notifications and enforces client review validation', () => {
    expect(
      resolveSafePassengerRoute({ deepLink: '//evil.example.com/phish' }),
    ).toBe('/passenger/my-rides');
    expect(
      resolveSafePassengerRoute({ deepLink: 'javascript:alert(1)' }),
    ).toBe('/passenger/my-rides');
    expect(
      resolveSafePassengerRoute({ deepLink: '/passenger/requests/bk-123' }),
    ).toBe('/passenger/requests/bk-123');
    expect(
      resolveSafePassengerRoute({ incidentId: 'sos-9' }),
    ).toBe('/passenger/sos');

    expect(
      passengerService.validateReviewInput({
        bookingId: 'bk-1',
        rating: 0,
        tags: [],
        comment: 'Bad',
      }),
    ).toContain('between 1 and 5');
  });

  it('fails closed for Web Push registration in non-browser SSR/Node environment', async () => {
    expect(isWebPushBrowserSupported()).toBe(false);
    const pushRes = await enableAndRegisterWebPush();
    expect(pushRes.ok).toBe(false);
    expect(pushRes.status).toBe('UNSUPPORTED_BROWSER');
  });
});
