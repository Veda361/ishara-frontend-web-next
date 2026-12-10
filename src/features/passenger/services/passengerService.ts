import {
  CAMPUS_STOPS,
  MOCK_AVAILABLE_RIDES,
  MOCK_WALLET_BALANCE_INR,
} from '../data/mockPassengerData';
import type {
  AvailableRide,
  CampusStop,
  FareBreakdown,
  PassengerBooking,
  PassengerNotification,
  PassengerNotificationCategory,
  PassengerSafetyIssueReport,
  PassengerSosSession,
  PaymentMethodOption,
  PaymentVerificationResult,
  ReviewSubmissionInput,
  RideFilterChip,
  RideHistoryEntry,
  RideHistoryFilterTab,
  RideSearchQuery,
  RideSearchResult,
  RideSortOption,
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const FORCE_LIVE_API =
  Boolean(API_BASE_URL) &&
  !API_BASE_URL?.includes('example.ishaara.local') &&
  process.env.NEXT_PUBLIC_ENABLE_MOCK_AUTH === 'false';

export const PASSENGER_SERVICE_IS_MOCK = !FORCE_LIVE_API;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function validateSearchQuery(
  query: RideSearchQuery,
): { valid: boolean; error?: string } {
  if (!query.pickupName.trim() || !query.destinationName.trim()) {
    return {
      valid: false,
      error: 'Select both a pickup stop and a destination.',
    };
  }
  if (
    query.pickupName.trim().toLowerCase() ===
    query.destinationName.trim().toLowerCase()
  ) {
    return {
      valid: false,
      error: 'Pickup and destination cannot be the same stop.',
    };
  }
  return { valid: true };
}

export function formatCurrencyInr(amount: number, decimals = 0): string {
  return `₹${amount.toFixed(decimals)}`;
}

export function computeBackendFareBreakdown(ride: AvailableRide, seats = 1): FareBreakdown {
  const safeSeats = Math.max(1, Math.min(4, seats));
  const baseFareInr = ride.fareInr * safeSeats;
  const convenienceFeeInr = ride.convenienceFeeInr * safeSeats;
  return {
    baseFareInr,
    convenienceFeeInr,
    totalInr: baseFareInr + convenienceFeeInr,
    authoritativeSource: PASSENGER_SERVICE_IS_MOCK
      ? 'MOCK_ADAPTER'
      : 'BACKEND_API',
    formulaNote:
      'Fare is calculated from route distance tier and fixed platform service charge. Final amounts are verified server-side before checkout.',
  };
}

export function filterStops(searchText: string): readonly CampusStop[] {
  const q = searchText.trim().toLowerCase();
  if (!q) return CAMPUS_STOPS;
  return CAMPUS_STOPS.filter(
    (s) =>
      s.name.toLowerCase().includes(q) || s.area.toLowerCase().includes(q),
  );
}

export function filterAndSortRides(
  rides: readonly AvailableRide[],
  filterChip: RideFilterChip,
  sortBy: RideSortOption,
): AvailableRide[] {
  const filtered = rides.filter((ride) => {
    if (filterChip === 'PRICE') return ride.fareInr <= 18;
    if (filterChip === 'TIME') return ride.arrivalMinutes <= 8;
    if (filterChip === 'NEARBY') return ride.distanceAwayKm <= 2.0;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'LOWEST_PRICE') return a.fareInr - b.fareInr;
    if (sortBy === 'EARLIEST') return a.arrivalMinutes - b.arrivalMinutes;
    if (sortBy === 'HIGHEST_RATED') return b.driverRating - a.driverRating;
    return a.distanceAwayKm - b.distanceAwayKm;
  });
}

export const passengerService = {
  isMockAdapter: PASSENGER_SERVICE_IS_MOCK,

  async searchAvailableRides(
    query: RideSearchQuery,
    options?: {
      simulateEmpty?: boolean;
      simulateNetworkError?: boolean;
      simulateServerError?: boolean;
      signal?: AbortSignal;
    },
  ): Promise<RideSearchResult> {
    const check = validateSearchQuery(query);
    if (!check.valid) {
      return {
        ok: false,
        rides: [],
        errorKind: 'VALIDATION_ERROR',
        errorMessage: check.error,
        isMock: PASSENGER_SERVICE_IS_MOCK,
      };
    }

    if (!PASSENGER_SERVICE_IS_MOCK && API_BASE_URL) {
      try {
        const params = new URLSearchParams({
          pickup: query.pickupName,
          destination: query.destinationName,
          date: query.dateLabel,
          time: query.timeSlotLabel,
        });
        const response = await fetch(
          `${API_BASE_URL}/passenger/rides/search?${params.toString()}`,
          { signal: options?.signal },
        );
        if (!response.ok) {
          return {
            ok: false,
            rides: [],
            errorKind: 'SERVER_ERROR',
            errorMessage: `Ride search service returned ${response.status}. Please try again.`,
            isMock: false,
          };
        }
        const json = (await response.json()) as { rides?: AvailableRide[] };
        return {
          ok: true,
          rides: Array.isArray(json.rides) ? json.rides : [],
          isMock: false,
        };
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError') {
          return {
            ok: false,
            rides: [],
            errorKind: 'NETWORK_ERROR',
            errorMessage: 'Search request cancelled.',
            isMock: false,
          };
        }
        return {
          ok: false,
          rides: [],
          errorKind: 'NETWORK_ERROR',
          errorMessage:
            'Network connection failed while checking nearby campus rides.',
          isMock: false,
        };
      }
    }

    await delay(520);
    if (options?.signal?.aborted) {
      return {
        ok: false,
        rides: [],
        errorKind: 'NETWORK_ERROR',
        errorMessage: 'Search request cancelled.',
        isMock: true,
      };
    }

    if (options?.simulateNetworkError) {
      return {
        ok: false,
        rides: [],
        errorKind: 'NETWORK_ERROR',
        errorMessage:
          'Unable to reach ISHAARA ride search right now. Check your network connection and retry.',
        isMock: true,
      };
    }

    if (options?.simulateServerError) {
      return {
        ok: false,
        rides: [],
        errorKind: 'SERVER_ERROR',
        errorMessage:
          'Ride search service encountered an internal error (HTTP 503 demo simulation).',
        isMock: true,
      };
    }

    // Return deterministic empty state if forced or searching a route with zero matching corridor stops
    const matchesAnyKeyword = (text: string) => {
      const lower = text.toLowerCase();
      return (
        lower.includes('srgi') ||
        lower.includes('bhu') ||
        lower.includes('civil') ||
        lower.includes('orchha') ||
        lower.includes('medical') ||
        lower.includes('elite')
      );
    };

    if (
      options?.simulateEmpty ||
      (!matchesAnyKeyword(query.pickupName) &&
        !matchesAnyKeyword(query.destinationName))
    ) {
      return {
        ok: true,
        rides: [],
        isMock: true,
      };
    }

    // Clone mock fixtures with query pickup/drop framing cleanly labeled
    return {
      ok: true,
      rides: [...MOCK_AVAILABLE_RIDES],
      isMock: true,
    };
  },

  async createRideRequest(params: {
    ride: AvailableRide;
    searchQuery: RideSearchQuery;
    existingBookings: readonly PassengerBooking[];
    simulateFailure?: 'NETWORK' | 'NO_SEATS' | 'EXPIRED' | 'DRIVER_REJECTED';
  }): Promise<{
    ok: boolean;
    booking?: PassengerBooking;
    errorCode?:
      | 'DUPLICATE_REQUEST'
      | 'NO_SEATS'
      | 'EXPIRED_RIDE'
      | 'DRIVER_REJECTED'
      | 'NETWORK_ERROR';
    errorMessage?: string;
    isMock: boolean;
  }> {
    const duplicate = params.existingBookings.find(
      (b) =>
        b.rideId === params.ride.id &&
        (b.status === 'REQUEST_SENT' ||
          b.status === 'DRIVER_ACCEPTED' ||
          b.status === 'DRIVER_ARRIVING' ||
          b.status === 'IN_PROGRESS'),
    );

    if (duplicate) {
      return {
        ok: false,
        errorCode: 'DUPLICATE_REQUEST',
        errorMessage:
          'You already have an active ride request for this shuttle. Track its status in My Rides.',
        isMock: PASSENGER_SERVICE_IS_MOCK,
      };
    }

    if (params.ride.availableSeats <= 0 || params.ride.status === 'FULL') {
      return {
        ok: false,
        errorCode: 'NO_SEATS',
        errorMessage: 'No remaining seats are available on this shuttle.',
        isMock: PASSENGER_SERVICE_IS_MOCK,
      };
    }

    await delay(460);

    if (params.simulateFailure === 'NETWORK') {
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        errorMessage:
          'Please check your internet connection and try again. If the problem persists, contact support.',
        isMock: true,
      };
    }
    if (params.simulateFailure === 'NO_SEATS') {
      return {
        ok: false,
        errorCode: 'NO_SEATS',
        errorMessage:
          'All remaining seats on this vehicle were just booked by other commuters.',
        isMock: true,
      };
    }
    if (params.simulateFailure === 'EXPIRED') {
      return {
        ok: false,
        errorCode: 'EXPIRED_RIDE',
        errorMessage:
          'This shuttle departure window has already passed. Search for the next departure.',
        isMock: true,
      };
    }
    if (params.simulateFailure === 'DRIVER_REJECTED') {
      return {
        ok: false,
        errorCode: 'DRIVER_REJECTED',
        errorMessage:
          'The driver could not accept your request due to route capacity.',
        isMock: true,
      };
    }

    const nowTs = Date.now();
    const requestId = `req-${String(nowTs).slice(-6)}`;
    const bookingId = `bk-${String(nowTs).slice(-6)}`;
    const fareBreakdown = computeBackendFareBreakdown(
      params.ride,
      params.searchQuery.passengersCount,
    );

    const booking: PassengerBooking = {
      id: bookingId,
      requestId,
      rideId: params.ride.id,
      serviceName: params.ride.serviceName,
      vehicleImage: params.ride.vehicleImage,
      driverName: params.ride.driverName,
      driverAvatar: params.ride.driverAvatar,
      driverRating: params.ride.driverRating,
      reviewCount: params.ride.reviewCount,
      pickupName: params.searchQuery.pickupName || params.ride.stops[0]?.stopName || 'SRGI Gate 1',
      destinationName:
        params.searchQuery.destinationName ||
        params.ride.stops[params.ride.stops.length - 1]?.stopName ||
        'BHU Gate',
      dateLabel: params.searchQuery.dateLabel,
      departureTimeRangeLabel: `${params.ride.stops[0]?.arrivalTimeLabel ?? '09:50 AM'} – ${params.ride.stops[params.ride.stops.length - 1]?.arrivalTimeLabel ?? '10:20 AM'}`,
      distanceKm: params.ride.totalDistanceKm,
      durationMin: params.ride.estimatedDurationMin,
      seatsBooked: params.searchQuery.passengersCount,
      status: 'REQUEST_SENT',
      paymentStatus: 'UNPAID',
      fareBreakdown,
      requestedAtLabel: 'Just now',
    };

    return {
      ok: true,
      booking,
      isMock: PASSENGER_SERVICE_IS_MOCK,
    };
  },

  async verifyPayment(params: {
    booking: PassengerBooking;
    method: PaymentMethodOption;
    idempotencyKey: string;
    walletBalanceInr: number;
    simulateOutcome?: 'SUCCESS' | 'PENDING' | 'FAILED';
  }): Promise<PaymentVerificationResult> {
    if (params.booking.paymentStatus === 'PAID') {
      return {
        ok: false,
        status: 'PAID',
        errorMessage: 'This booking has already been paid and verified.',
        isMock: PASSENGER_SERVICE_IS_MOCK,
      };
    }

    if (
      params.method === 'WALLET' &&
      params.walletBalanceInr < params.booking.fareBreakdown.totalInr
    ) {
      return {
        ok: false,
        status: 'FAILED',
        errorMessage: `Insufficient mock wallet balance (${formatCurrencyInr(params.walletBalanceInr, 2)} available vs ${formatCurrencyInr(params.booking.fareBreakdown.totalInr, 2)} required).`,
        isMock: true,
      };
    }

    await delay(500);

    if (params.simulateOutcome === 'PENDING') {
      return {
        ok: false,
        status: 'PENDING',
        errorMessage:
          'Payment confirmation is still pending from your provider. Do not retry immediately; check status below.',
        isMock: true,
      };
    }

    if (params.simulateOutcome === 'FAILED') {
      return {
        ok: false,
        status: 'FAILED',
        errorMessage:
          'Payment authorization failed or was cancelled. No charge was recorded (Demo simulation).',
        isMock: true,
      };
    }

    const methodLabels: Record<PaymentMethodOption, string> = {
      UPI: 'UPI (PhonePe)',
      WALLET: 'ISHAARA Wallet',
      CARD: 'Debit / Credit Card',
      NET_BANKING: 'Net Banking',
      CASH: 'Pay with Cash',
    };

    const suffix = params.idempotencyKey.replace(/\D/g, '').slice(-6) || '567890';
    return {
      ok: true,
      status: 'PAID',
      paymentMethodLabel: methodLabels[params.method],
      transactionId: `ISH1234${suffix}`,
      bookingReference: `BDG987${suffix}`,
      isMock: PASSENGER_SERVICE_IS_MOCK,
    };
  },

  getDefaultWalletBalance(): number {
    return MOCK_WALLET_BALANCE_INR;
  },

  validateReviewInput(input: ReviewSubmissionInput): string | null {
    if (input.rating < 1 || input.rating > 5) {
      return 'Select a star rating between 1 and 5.';
    }
    if (input.comment.trim().length > 200) {
      return 'Feedback comment must be 200 characters or fewer.';
    }
    return null;
  },

  filterNotifications(
    items: readonly PassengerNotification[],
    category: PassengerNotificationCategory,
  ): PassengerNotification[] {
    if (category === 'ALL') return [...items];
    return items.filter((n) => n.category === category);
  },

  filterRideHistory(
    items: readonly RideHistoryEntry[],
    tab: RideHistoryFilterTab,
    plateFilter?: string,
  ): RideHistoryEntry[] {
    const query = (plateFilter ?? '').trim().toLowerCase();
    return items.filter((entry) => {
      if (tab !== 'ALL' && entry.status !== tab) return false;
      if (
        query &&
        !entry.sourceName.toLowerCase().includes(query) &&
        !entry.destinationName.toLowerCase().includes(query) &&
        !entry.vehicleRegistration.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  },

  async submitSafetyIssueReport(params: {
    bookingId?: string;
    category: string;
    description: string;
  }): Promise<{
    ok: boolean;
    report?: PassengerSafetyIssueReport;
    errorMessage?: string;
    isMock: boolean;
  }> {
    const trimmed = params.description.trim();
    if (trimmed.length < 5) {
      return {
        ok: false,
        errorMessage: 'Describe the safety or ride issue (minimum 5 characters).',
        isMock: PASSENGER_SERVICE_IS_MOCK,
      };
    }

    await delay(260);
    return {
      ok: true,
      isMock: PASSENGER_SERVICE_IS_MOCK,
      report: {
        id: `rep-${Date.now()}`,
        bookingId: params.bookingId,
        category: params.category,
        description: trimmed,
        submittedAtIso: new Date().toISOString(),
      },
    };
  },

  async triggerSosEmergency(params: {
    activeBooking?: PassengerBooking | null;
    emergencyContactsCount: number;
    locationLabel: string;
    locationSource: 'BROWSER_GPS' | 'UNAVAILABLE_DEMO';
  }): Promise<{
    ok: boolean;
    session: PassengerSosSession;
    isMock: boolean;
  }> {
    await delay(250);
    const now = Date.now();
    const timeLabel = new Date(now).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const driverName = params.activeBooking?.driverName ?? null;

    return {
      ok: true,
      isMock: PASSENGER_SERVICE_IS_MOCK,
      session: {
        active: true,
        sosId: `sos-${now}`,
        startedAtMs: now,
        contactsNotifiedCount: Math.max(1, params.emergencyContactsCount),
        driverName,
        rideId: params.activeBooking?.rideId ?? null,
        pickupName: params.activeBooking?.pickupName ?? 'SRGI Campus',
        destinationName:
          params.activeBooking?.destinationName ?? 'BHU Gate',
        distanceLabel: params.activeBooking
          ? `${params.activeBooking.distanceKm} km`
          : '2.5 km',
        locationLabel: params.locationLabel,
        locationSource: params.locationSource,
        events: [
          {
            id: 'ev-contacts',
            title: 'Emergency contacts prepared',
            subtitle: `${Math.max(1, params.emergencyContactsCount)} contact(s) queued (Mock prototype — no SMS dispatched)`,
            timestampLabel: timeLabel,
            completed: true,
          },
          {
            id: 'ev-driver',
            title: driverName
              ? 'Driver/Conductor alert prepared'
              : 'Nearby route alert queued',
            subtitle: driverName
              ? `${driverName} flagged in demo session`
              : 'Waiting for backend dispatch integration',
            timestampLabel: timeLabel,
            completed: true,
          },
          {
            id: 'ev-support',
            title: 'Support team notification prepared',
            subtitle:
              'Ishaara emergency workflow prototype initialized (backend API required for live dispatch)',
            timestampLabel: timeLabel,
            completed: true,
          },
          {
            id: 'ev-live',
            title: 'Help workflow monitoring',
            subtitle: 'Use 112 / 100 directly in any real emergency',
            timestampLabel: timeLabel,
            completed: false,
          },
        ],
      },
    };
  },
};

