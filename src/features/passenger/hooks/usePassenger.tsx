'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CAMPUS_STOPS,
  DEFAULT_RECENT_SEARCH_IDS,
  DEFAULT_SEARCH_QUERY,
  INITIAL_PASSENGER_BOOKINGS,
  INITIAL_PASSENGER_NOTIFICATIONS,
  INITIAL_SAVED_LOCATIONS,
  MOCK_AVAILABLE_RIDES,
  MOCK_RIDE_HISTORY_ENTRIES,
  MOCK_WALLET_BALANCE_INR,
} from '../data/mockPassengerData';
import { passengerService } from '../services/passengerService';
import type {
  AvailableRide,
  CampusStop,
  PassengerBooking,
  PassengerBookingStatus,
  PassengerNotification,
  PassengerSafetyIssueReport,
  PassengerSosSession,
  PaymentMethodOption,
  PaymentVerificationResult,
  ReviewSubmissionInput,
  RideHistoryEntry,
  RideSearchQuery,
  SavedLocationItem,
} from '../types';

const PASSENGER_STORAGE_KEY = 'ishaara.passenger.flow.v1';

interface PersistedPassengerState {
  searchQuery: RideSearchQuery;
  recentStopIds: string[];
  favoriteRideIds: string[];
  bookings: PassengerBooking[];
  notifications: PassengerNotification[];
  savedLocations: SavedLocationItem[];
  safetyReports: PassengerSafetyIssueReport[];
  sosSession: PassengerSosSession | null;
  liveLocationSharingActive: boolean;
  customAvatarUrl: string | null;
  walletBalanceInr: number;
  failedAttempt: {
    requestId: string;
    rideId: string;
    reason: string;
  } | null;
}

function createInitialPassengerState(): PersistedPassengerState {
  return {
    searchQuery: DEFAULT_SEARCH_QUERY,
    recentStopIds: [...DEFAULT_RECENT_SEARCH_IDS],
    favoriteRideIds: [],
    bookings: [...INITIAL_PASSENGER_BOOKINGS],
    notifications: [...INITIAL_PASSENGER_NOTIFICATIONS],
    savedLocations: [...INITIAL_SAVED_LOCATIONS],
    safetyReports: [],
    sosSession: null,
    liveLocationSharingActive: false,
    customAvatarUrl: null,
    walletBalanceInr: MOCK_WALLET_BALANCE_INR,
    failedAttempt: null,
  };
}

interface PassengerContextValue {
  hydrated: boolean;
  searchQuery: RideSearchQuery;
  recentSearches: readonly CampusStop[];
  favoriteRideIds: readonly string[];
  bookings: readonly PassengerBooking[];
  notifications: readonly PassengerNotification[];
  unreadNotificationsCount: number;
  rideHistoryEntries: readonly RideHistoryEntry[];
  savedLocations: readonly SavedLocationItem[];
  safetyReports: readonly PassengerSafetyIssueReport[];
  sosSession: PassengerSosSession | null;
  liveLocationSharingActive: boolean;
  customAvatarUrl: string | null;
  walletBalanceInr: number;
  failedAttempt: PersistedPassengerState['failedAttempt'];
  updateSearchQuery: (partial: Partial<RideSearchQuery>) => void;
  swapSearchStops: () => void;
  recordRecentStop: (stopId: string) => void;
  clearRecentSearches: () => void;
  toggleFavoriteRide: (rideId: string) => void;
  getRideById: (rideId: string) => AvailableRide | null;
  getBookingById: (bookingId: string) => PassengerBooking | null;
  getBookingByRequestId: (requestId: string) => PassengerBooking | null;
  requestRide: (
    ride: AvailableRide,
    simulateFailure?: 'NETWORK' | 'NO_SEATS' | 'EXPIRED',
  ) => Promise<{
    ok: boolean;
    booking?: PassengerBooking;
    failedRequestId?: string;
    errorMessage?: string;
  }>;
  retryFailedRideRequest: () => Promise<{
    ok: boolean;
    booking?: PassengerBooking;
    errorMessage?: string;
  }>;
  advanceBookingStatus: (
    bookingId: string,
    nextStatus: PassengerBookingStatus,
  ) => void;
  cancelBooking: (bookingId: string) => void;
  processBookingPayment: (
    bookingId: string,
    method: PaymentMethodOption,
    simulateOutcome?: 'SUCCESS' | 'PENDING' | 'FAILED',
  ) => Promise<PaymentVerificationResult>;
  submitReview: (
    input: ReviewSubmissionInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearAllNotifications: () => void;
  addSavedLocation: (label: string, stopName: string, area: string) => void;
  removeSavedLocation: (id: string) => void;
  setCustomAvatarUrl: (url: string | null) => void;
  toggleLiveLocationSharing: (next?: boolean) => void;
  submitSafetyReport: (
    category: string,
    description: string,
    bookingId?: string,
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  triggerSos: (params: {
    emergencyContactsCount: number;
    locationLabel: string;
    locationSource: 'BROWSER_GPS' | 'UNAVAILABLE_DEMO';
  }) => Promise<PassengerSosSession>;
  endSos: () => void;
}

const PassengerContext = createContext<PassengerContextValue | null>(null);

export function PassengerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedPassengerState>(
    createInitialPassengerState,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PASSENGER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedPassengerState>;
        if (parsed && typeof parsed === 'object') {
          const base = createInitialPassengerState();
          setState({
            searchQuery: parsed.searchQuery
              ? { ...base.searchQuery, ...parsed.searchQuery }
              : base.searchQuery,
            recentStopIds: Array.isArray(parsed.recentStopIds)
              ? parsed.recentStopIds
              : base.recentStopIds,
            favoriteRideIds: Array.isArray(parsed.favoriteRideIds)
              ? parsed.favoriteRideIds
              : [],
            bookings: Array.isArray(parsed.bookings)
              ? parsed.bookings
              : base.bookings,
            notifications: Array.isArray(parsed.notifications)
              ? parsed.notifications
              : base.notifications,
            savedLocations: Array.isArray(parsed.savedLocations)
              ? parsed.savedLocations
              : base.savedLocations,
            safetyReports: Array.isArray(parsed.safetyReports)
              ? parsed.safetyReports
              : [],
            sosSession: parsed.sosSession ?? null,
            liveLocationSharingActive: Boolean(parsed.liveLocationSharingActive),
            customAvatarUrl:
              typeof parsed.customAvatarUrl === 'string'
                ? parsed.customAvatarUrl
                : null,
            walletBalanceInr:
              typeof parsed.walletBalanceInr === 'number'
                ? parsed.walletBalanceInr
                : base.walletBalanceInr,
            failedAttempt: parsed.failedAttempt ?? null,
          });
        }
      }
    } catch {
      // Ignore storage error
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(
        PASSENGER_STORAGE_KEY,
        JSON.stringify(state),
      );
    } catch {
      // Ignore storage quota restrictions
    }
  }, [hydrated, state]);

  const recentSearches = useMemo(() => {
    return state.recentStopIds
      .map((id) => CAMPUS_STOPS.find((stop) => stop.id === id))
      .filter((stop): stop is CampusStop => Boolean(stop));
  }, [state.recentStopIds]);

  const updateSearchQuery = useCallback((partial: Partial<RideSearchQuery>) => {
    setState((prev) => ({
      ...prev,
      searchQuery: { ...prev.searchQuery, ...partial },
    }));
  }, []);

  const swapSearchStops = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchQuery: {
        ...prev.searchQuery,
        pickupId: prev.searchQuery.destinationId,
        pickupName: prev.searchQuery.destinationName,
        pickupArea: prev.searchQuery.destinationArea,
        destinationId: prev.searchQuery.pickupId,
        destinationName: prev.searchQuery.pickupName,
        destinationArea: prev.searchQuery.pickupArea,
      },
    }));
  }, []);

  const recordRecentStop = useCallback((stopId: string) => {
    setState((prev) => {
      const nextIds = [
        stopId,
        ...prev.recentStopIds.filter((id) => id !== stopId),
      ].slice(0, 6);
      return { ...prev, recentStopIds: nextIds };
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setState((prev) => ({ ...prev, recentStopIds: [] }));
  }, []);

  const toggleFavoriteRide = useCallback((rideId: string) => {
    setState((prev) => {
      const exists = prev.favoriteRideIds.includes(rideId);
      return {
        ...prev,
        favoriteRideIds: exists
          ? prev.favoriteRideIds.filter((id) => id !== rideId)
          : [...prev.favoriteRideIds, rideId],
      };
    });
  }, []);

  const getRideById = useCallback(
    (rideId: string): AvailableRide | null =>
      MOCK_AVAILABLE_RIDES.find((r) => r.id === rideId) ?? null,
    [],
  );

  const getBookingById = useCallback(
    (bookingId: string): PassengerBooking | null =>
      state.bookings.find((b) => b.id === bookingId) ?? null,
    [state.bookings],
  );

  const getBookingByRequestId = useCallback(
    (requestId: string): PassengerBooking | null =>
      state.bookings.find((b) => b.requestId === requestId) ?? null,
    [state.bookings],
  );

  const requestRide = useCallback(
    async (
      ride: AvailableRide,
      simulateFailure?: 'NETWORK' | 'NO_SEATS' | 'EXPIRED',
    ) => {
      const res = await passengerService.createRideRequest({
        ride,
        searchQuery: state.searchQuery,
        existingBookings: state.bookings,
        simulateFailure,
      });

      if (!res.ok || !res.booking) {
        const failedReqId = `failed-${ride.id}`;
        setState((prev) => ({
          ...prev,
          failedAttempt: {
            requestId: failedReqId,
            rideId: ride.id,
            reason:
              res.errorMessage ??
              'We could not send your ride request. Please try again.',
          },
        }));
        return {
          ok: false,
          failedRequestId: failedReqId,
          errorMessage: res.errorMessage,
        };
      }

      const createdBooking = res.booking;
      setState((prev) => ({
        ...prev,
        failedAttempt: null,
        bookings: [createdBooking, ...prev.bookings],
      }));

      return { ok: true, booking: createdBooking };
    },
    [state.bookings, state.searchQuery],
  );

  const retryFailedRideRequest = useCallback(async () => {
    const failed = state.failedAttempt;
    if (!failed) {
      return { ok: false, errorMessage: 'No failed request found to retry.' };
    }
    const ride = getRideById(failed.rideId);
    if (!ride) {
      return { ok: false, errorMessage: 'Selected shuttle is unavailable.' };
    }
    const res = await requestRide(ride);
    return {
      ok: res.ok,
      booking: res.booking,
      errorMessage: res.errorMessage,
    };
  }, [getRideById, requestRide, state.failedAttempt]);

  const advanceBookingStatus = useCallback(
    (bookingId: string, nextStatus: PassengerBookingStatus) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: nextStatus } : b,
        ),
      }));
    },
    [],
  );

  const cancelBooking = useCallback((bookingId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId &&
        (b.status === 'REQUEST_SENT' ||
          b.status === 'DRIVER_ACCEPTED' ||
          b.status === 'DRIVER_ARRIVING')
          ? { ...b, status: 'CANCELLED' }
          : b,
      ),
    }));
  }, []);

  const processBookingPayment = useCallback(
    async (
      bookingId: string,
      method: PaymentMethodOption,
      simulateOutcome?: 'SUCCESS' | 'PENDING' | 'FAILED',
    ): Promise<PaymentVerificationResult> => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) {
        return {
          ok: false,
          status: 'FAILED',
          errorMessage: 'Booking was not found.',
          isMock: passengerService.isMockAdapter,
        };
      }

      const idempotencyKey = `${bookingId}-${method}-${Date.now()}`;
      const result = await passengerService.verifyPayment({
        booking: target,
        method,
        idempotencyKey,
        walletBalanceInr: state.walletBalanceInr,
        simulateOutcome,
      });

      setState((prev) => ({
        ...prev,
        walletBalanceInr:
          result.ok && method === 'WALLET'
            ? Math.max(
                0,
                prev.walletBalanceInr - target.fareBreakdown.totalInr,
              )
            : prev.walletBalanceInr,
        bookings: prev.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          if (!result.ok) {
            return { ...b, paymentStatus: result.status };
          }
          return {
            ...b,
            paymentStatus: 'PAID',
            paymentMethod: method,
            paymentMethodLabel: result.paymentMethodLabel,
            transactionId: result.transactionId,
            bookingReference: result.bookingReference,
            status:
              b.status === 'REQUEST_SENT' ? 'DRIVER_ACCEPTED' : b.status,
          };
        }),
      }));

      return result;
    },
    [state.bookings, state.walletBalanceInr],
  );

  const submitReview = useCallback(
    async (
      input: ReviewSubmissionInput,
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = state.bookings.find((b) => b.id === input.bookingId);
      if (!target) {
        return { ok: false, error: 'Ride booking was not found.' };
      }
      if (target.status !== 'COMPLETED') {
        return {
          ok: false,
          error: 'Only completed rides can be reviewed.',
        };
      }
      if (target.reviewSubmitted) {
        return {
          ok: false,
          error: 'You have already submitted a review for this ride.',
        };
      }

      const validationErr = passengerService.validateReviewInput(input);
      if (validationErr) {
        return { ok: false, error: validationErr };
      }

      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === input.bookingId
            ? {
                ...b,
                reviewSubmitted: true,
                reviewRating: input.rating,
                reviewTags: [...input.tags],
                reviewComment: input.comment.trim() || undefined,
              }
            : b,
        ),
      }));

      return { ok: true };
    },
    [state.bookings],
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  const rideHistoryEntries = useMemo<RideHistoryEntry[]>(() => {
    // Sync live bookings into Ride History alongside historical fixtures
    const dynamicFromBookings: RideHistoryEntry[] = state.bookings.map((b) => {
      const status: RideHistoryEntry['status'] =
        b.status === 'COMPLETED'
          ? 'COMPLETED'
          : b.status === 'CANCELLED'
            ? 'CANCELLED'
            : 'PENDING';
      const [dep = '09:50 AM', arr = '10:20 AM'] =
        b.departureTimeRangeLabel.split('–').map((s) => s.trim());
      return {
        id: `hist-${b.id}`,
        rideId: b.rideId,
        bookingId: b.id,
        dayNumber: '12',
        monthLabel: 'Oct',
        period: 'THIS_WEEK',
        periodHeading: 'This Week',
        sourceName: b.pickupName,
        destinationName: b.destinationName,
        departureTimeLabel: dep,
        arrivalTimeLabel: arr,
        durationMin: b.durationMin,
        vehicleImage: b.vehicleImage,
        vehicleRegistration: 'UP32 AB 1234',
        fareInr: b.fareBreakdown.totalInr,
        status,
        destinationHref:
          b.paymentStatus === 'PAID'
            ? `/passenger/bookings/${b.id}/success`
            : `/passenger/requests/${b.requestId}`,
      };
    });

    return [...dynamicFromBookings, ...MOCK_RIDE_HISTORY_ENTRIES];
  }, [state.bookings]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const addSavedLocation = useCallback(
    (label: string, stopName: string, area: string) => {
      if (!label.trim() || !stopName.trim()) return;
      setState((prev) => ({
        ...prev,
        savedLocations: [
          ...prev.savedLocations,
          {
            id: `loc-${Date.now()}`,
            label: label.trim(),
            stopName: stopName.trim(),
            area: area.trim() || 'Jhansi',
            tag: 'FREQUENT',
          },
        ],
      }));
    },
    [],
  );

  const removeSavedLocation = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedLocations: prev.savedLocations.filter((l) => l.id !== id),
    }));
  }, []);

  const setCustomAvatarUrl = useCallback((url: string | null) => {
    setState((prev) => ({ ...prev, customAvatarUrl: url }));
  }, []);

  const toggleLiveLocationSharing = useCallback((next?: boolean) => {
    setState((prev) => ({
      ...prev,
      liveLocationSharingActive:
        typeof next === 'boolean' ? next : !prev.liveLocationSharingActive,
    }));
  }, []);

  const submitSafetyReport = useCallback(
    async (category: string, description: string, bookingId?: string) => {
      const res = await passengerService.submitSafetyIssueReport({
        category,
        description,
        bookingId,
      });
      if (!res.ok || !res.report) {
        return { ok: false, errorMessage: res.errorMessage };
      }
      const created = res.report;
      setState((prev) => ({
        ...prev,
        safetyReports: [created, ...prev.safetyReports],
      }));
      return { ok: true };
    },
    [],
  );

  const triggerSos = useCallback(
    async (params: {
      emergencyContactsCount: number;
      locationLabel: string;
      locationSource: 'BROWSER_GPS' | 'UNAVAILABLE_DEMO';
    }) => {
      const activeBooking =
        state.bookings.find(
          (b) =>
            b.status === 'IN_PROGRESS' ||
            b.status === 'DRIVER_ARRIVING' ||
            b.status === 'DRIVER_ACCEPTED',
        ) ?? null;

      const res = await passengerService.triggerSosEmergency({
        activeBooking,
        emergencyContactsCount: params.emergencyContactsCount,
        locationLabel: params.locationLabel,
        locationSource: params.locationSource,
      });

      setState((prev) => ({
        ...prev,
        sosSession: res.session,
        liveLocationSharingActive: true,
        notifications: [
          {
            id: `p-notif-sos-${Date.now()}`,
            category: 'RIDE_UPDATES',
            group: 'TODAY',
            iconKey: 'alert',
            tone: 'red',
            title: 'SOS safety workflow activated',
            description: `Location sharing prepared near ${params.locationLabel} (Demo workflow).`,
            timeLabel: 'Just now',
            read: false,
            destinationHref: '/passenger/sos',
          },
          ...prev.notifications,
        ],
      }));

      return res.session;
    },
    [state.bookings],
  );

  const endSos = useCallback(() => {
    setState((prev) => ({
      ...prev,
      sosSession: null,
      liveLocationSharingActive: false,
    }));
  }, []);

  const value = useMemo<PassengerContextValue>(
    () => ({
      hydrated,
      searchQuery: state.searchQuery,
      recentSearches,
      favoriteRideIds: state.favoriteRideIds,
      bookings: state.bookings,
      notifications: state.notifications,
      unreadNotificationsCount,
      rideHistoryEntries,
      savedLocations: state.savedLocations,
      safetyReports: state.safetyReports,
      sosSession: state.sosSession,
      liveLocationSharingActive: state.liveLocationSharingActive,
      customAvatarUrl: state.customAvatarUrl,
      walletBalanceInr: state.walletBalanceInr,
      failedAttempt: state.failedAttempt,
      updateSearchQuery,
      swapSearchStops,
      recordRecentStop,
      clearRecentSearches,
      toggleFavoriteRide,
      getRideById,
      getBookingById,
      getBookingByRequestId,
      requestRide,
      retryFailedRideRequest,
      advanceBookingStatus,
      cancelBooking,
      processBookingPayment,
      submitReview,
      markNotificationRead,
      markAllNotificationsRead,
      clearAllNotifications,
      addSavedLocation,
      removeSavedLocation,
      setCustomAvatarUrl,
      toggleLiveLocationSharing,
      submitSafetyReport,
      triggerSos,
      endSos,
    }),
    [
      hydrated,
      state.searchQuery,
      state.favoriteRideIds,
      state.bookings,
      state.notifications,
      state.savedLocations,
      state.safetyReports,
      state.sosSession,
      state.liveLocationSharingActive,
      state.customAvatarUrl,
      state.walletBalanceInr,
      state.failedAttempt,
      recentSearches,
      unreadNotificationsCount,
      rideHistoryEntries,
      updateSearchQuery,
      swapSearchStops,
      recordRecentStop,
      clearRecentSearches,
      toggleFavoriteRide,
      getRideById,
      getBookingById,
      getBookingByRequestId,
      requestRide,
      retryFailedRideRequest,
      advanceBookingStatus,
      cancelBooking,
      processBookingPayment,
      submitReview,
      markNotificationRead,
      markAllNotificationsRead,
      clearAllNotifications,
      addSavedLocation,
      removeSavedLocation,
      setCustomAvatarUrl,
      toggleLiveLocationSharing,
      submitSafetyReport,
      triggerSos,
      endSos,
    ],
  );

  return (
    <PassengerContext.Provider value={value}>
      {children}
    </PassengerContext.Provider>
  );
}

export function usePassenger() {
  const ctx = useContext(PassengerContext);
  if (!ctx) {
    throw new Error('usePassenger must be used inside PassengerProvider.');
  }
  return ctx;
}

