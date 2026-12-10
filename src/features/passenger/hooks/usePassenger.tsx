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
  MOCK_AVAILABLE_RIDES,
  MOCK_WALLET_BALANCE_INR,
} from '../data/mockPassengerData';
import { passengerService } from '../services/passengerService';
import type {
  AvailableRide,
  CampusStop,
  PassengerBooking,
  PassengerBookingStatus,
  PaymentMethodOption,
  PaymentVerificationResult,
  ReviewSubmissionInput,
  RideSearchQuery,
} from '../types';

const PASSENGER_STORAGE_KEY = 'ishaara.passenger.flow.v1';

interface PersistedPassengerState {
  searchQuery: RideSearchQuery;
  recentStopIds: string[];
  favoriteRideIds: string[];
  bookings: PassengerBooking[];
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

  const value = useMemo<PassengerContextValue>(
    () => ({
      hydrated,
      searchQuery: state.searchQuery,
      recentSearches,
      favoriteRideIds: state.favoriteRideIds,
      bookings: state.bookings,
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
    }),
    [
      hydrated,
      state.searchQuery,
      state.favoriteRideIds,
      state.bookings,
      state.walletBalanceInr,
      state.failedAttempt,
      recentSearches,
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

