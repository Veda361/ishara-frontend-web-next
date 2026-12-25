'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAnimationController } from '@/components/animations/AnimationProvider';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  CAMPUS_STOPS,
  DEFAULT_RECENT_SEARCH_IDS,
  DEFAULT_SEARCH_QUERY,
} from '../data/campusCatalog';
import {
  mapBookingToHistoryEntry,
  mapSosIncidentToResolvedSummary,
  mapSosIncidentToSession,
  passengerService,
} from '../services/passengerService';
import type {
  AvailableRide,
  CampusStop,
  PassengerBooking,
  PassengerNotification,
  PassengerSosSession,
  PaymentTransactionDto,
  PaymentVerificationResult,
  RealtimeConnectionStatus,
  ResolvedSosSummary,
  ReviewSubmissionInput,
  RideHistoryEntry,
  RideSearchQuery,
  SavedLocationItem,
  SosIncidentType,
  SupportTicketDto,
  SupportTicketFormInput,
} from '../types';
import {
  type LiveJourneyLocation,
  usePassengerRealtime,
} from './usePassengerRealtime';

interface FailedRequestAttempt {
  requestId: string;
  rideId: string;
  reason: string;
}

interface PassengerProviderState {
  searchQuery: RideSearchQuery;
  recentStopIds: string[];
  favoriteRideIds: string[];
  cachedRidesById: Record<string, AvailableRide>;
  bookings: PassengerBooking[];
  bookingsLoading: boolean;
  bookingsError: string | null;
  notifications: PassengerNotification[];
  notificationsLoading: boolean;
  savedLocations: SavedLocationItem[];
  supportTickets: SupportTicketDto[];
  sosSession: PassengerSosSession | null;
  resolvedSosSummary: ResolvedSosSummary | null;
  liveLocationSharingActive: boolean;
  customAvatarUrl: string | null;
  failedAttempt: FailedRequestAttempt | null;
}

function createInitialState(): PassengerProviderState {
  return {
    searchQuery: { ...DEFAULT_SEARCH_QUERY },
    recentStopIds: [...DEFAULT_RECENT_SEARCH_IDS],
    favoriteRideIds: [],
    cachedRidesById: {},
    bookings: [],
    bookingsLoading: false,
    bookingsError: null,
    notifications: [],
    notificationsLoading: false,
    savedLocations: [],
    supportTickets: [],
    sosSession: null,
    resolvedSosSummary: null,
    liveLocationSharingActive: false,
    customAvatarUrl: null,
    failedAttempt: null,
  };
}

interface PassengerContextValue {
  searchQuery: RideSearchQuery;
  recentSearches: CampusStop[];
  favoriteRideIds: string[];
  bookings: PassengerBooking[];
  bookingsLoading: boolean;
  bookingsError: string | null;
  notifications: PassengerNotification[];
  notificationsLoading: boolean;
  unreadNotificationsCount: number;
  rideHistoryEntries: RideHistoryEntry[];
  savedLocations: SavedLocationItem[];
  supportTickets: SupportTicketDto[];
  sosSession: PassengerSosSession | null;
  resolvedSosSummary: ResolvedSosSummary | null;
  liveLocationSharingActive: boolean;
  customAvatarUrl: string | null;
  failedAttempt: FailedRequestAttempt | null;
  realtimeStatus: RealtimeConnectionStatus;
  liveLocationsByJourneyId: Record<string, LiveJourneyLocation>;
  updateSearchQuery: (partial: Partial<RideSearchQuery>) => void;
  swapSearchStops: () => void;
  recordRecentStop: (stopId: string) => void;
  clearRecentSearches: () => void;
  toggleFavoriteRide: (rideId: string) => void;
  cacheSearchRides: (rides: readonly AvailableRide[]) => void;
  getRideById: (rideId: string) => AvailableRide | null;
  fetchRideById: (
    rideId: string,
    signal?: AbortSignal,
  ) => Promise<AvailableRide | null>;
  getBookingById: (bookingId: string) => PassengerBooking | null;
  getBookingByRequestId: (requestId: string) => PassengerBooking | null;
  refreshBookings: (signal?: AbortSignal) => Promise<void>;
  refreshBookingById: (
    bookingId: string,
    signal?: AbortSignal,
  ) => Promise<PassengerBooking | null>;
  requestRide: (
    ride: AvailableRide,
    idempotencyKey?: string,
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
  cancelBooking: (
    bookingId: string,
    reason?: string,
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  createPaymentOrder: (
    bookingId: string,
    idempotencyKey?: string,
  ) => Promise<{
    ok: boolean;
    order?: PaymentTransactionDto;
    errorMessage?: string;
  }>;
  verifyRazorpayPayment: (input: {
    bookingId: string;
    paymentId: string;
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }) => Promise<PaymentVerificationResult>;
  pollPaymentAndBooking: (
    paymentId: string,
    bookingId: string,
  ) => Promise<PaymentTransactionDto | null>;
  submitReview: (
    input: ReviewSubmissionInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshNotifications: (signal?: AbortSignal) => Promise<void>;
  addSavedLocation: (label: string, stopName: string, area: string) => void;
  removeSavedLocation: (id: string) => void;
  setCustomAvatarUrl: (url: string | null) => void;
  toggleLiveLocationSharing: (next?: boolean) => void;
  refreshSupportTickets: (signal?: AbortSignal) => Promise<void>;
  createSupportTicket: (
    input: SupportTicketFormInput,
  ) => Promise<{ ok: boolean; ticket?: SupportTicketDto; errorMessage?: string }>;
  triggerSos: (params: {
    bookingId?: string;
    journeyId?: string;
    incidentType?: SosIncidentType;
    coordinates?: { latitude: number; longitude: number; accuracyMeters?: number };
    locationLabel?: string;
    description?: string;
  }) => Promise<{ ok: boolean; incidentId?: string; errorMessage?: string }>;
  escalateSos: (
    incidentId: string,
    notes?: string,
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  refreshSos: (signal?: AbortSignal) => Promise<void>;
}

const PassengerContext = createContext<PassengerContextValue | null>(null);

export function PassengerProvider({ children }: { children: React.ReactNode }) {
  const { emitAnimationEvent, showToast } = useAnimationController();
  const { sessionStatus, user } = useAuthSession();
  const [state, setState] = useState<PassengerProviderState>(() =>
    createInitialState(),
  );

  const isAuthenticatedUser =
    sessionStatus === 'authenticated' && Boolean(user?.id);
  const currentUserId = user?.id ?? null;
  const prevUserIdRef = useRef<string | null>(null);

  const refreshBookings = useCallback(
    async (signal?: AbortSignal) => {
      if (!isAuthenticatedUser) return;
      setState((prev) => ({
        ...prev,
        bookingsLoading: true,
        bookingsError: null,
      }));
      const res = await passengerService.listMyBookings(signal);
      if (signal?.aborted) return;
      setState((prev) => ({
        ...prev,
        bookingsLoading: false,
        bookingsError: res.ok ? null : (res.errorMessage ?? 'Unable to load rides.'),
        ...(res.ok ? { bookings: res.bookings } : {}),
      }));
    },
    [isAuthenticatedUser],
  );

  const refreshNotifications = useCallback(
    async (signal?: AbortSignal) => {
      if (!isAuthenticatedUser) return;
      setState((prev) => ({ ...prev, notificationsLoading: true }));
      const items = await passengerService.listNotifications(1, 30, signal);
      if (signal?.aborted) return;
      setState((prev) => ({
        ...prev,
        notificationsLoading: false,
        notifications: items,
      }));
    },
    [isAuthenticatedUser],
  );

  const refreshSupportTickets = useCallback(
    async (signal?: AbortSignal) => {
      if (!isAuthenticatedUser) return;
      const res = await passengerService.listMySupportTickets(1, 20, signal);
      if (signal?.aborted) return;
      if (res.ok) {
        setState((prev) => ({ ...prev, supportTickets: res.items }));
      }
    },
    [isAuthenticatedUser],
  );

  const refreshSos = useCallback(
    async (signal?: AbortSignal) => {
      if (!isAuthenticatedUser) return;
      const incidents = await passengerService.listMySos(signal);
      if (signal?.aborted) return;
      const activeIncident = incidents.find(
        (i) =>
          i.status === 'OPEN' ||
          i.status === 'ACKNOWLEDGED' ||
          i.status === 'ESCALATED',
      );
      const latestTerminal = !activeIncident ? incidents[0] : undefined;

      setState((prev) => ({
        ...prev,
        sosSession: activeIncident ? mapSosIncidentToSession(activeIncident) : null,
        resolvedSosSummary: latestTerminal
          ? mapSosIncidentToResolvedSummary(latestTerminal)
          : null,
      }));
    },
    [isAuthenticatedUser],
  );

  useEffect(() => {
    if (prevUserIdRef.current !== currentUserId) {
      prevUserIdRef.current = currentUserId;
      setState(createInitialState());
    }

    if (!isAuthenticatedUser) {
      setState(createInitialState());
      return;
    }

    const controller = new AbortController();
    void Promise.all([
      refreshBookings(controller.signal),
      refreshNotifications(controller.signal),
      refreshSos(controller.signal),
      refreshSupportTickets(controller.signal),
    ]);

    return () => controller.abort();
  }, [
    isAuthenticatedUser,
    currentUserId,
    refreshBookings,
    refreshNotifications,
    refreshSos,
    refreshSupportTickets,
  ]);

  const activeJourneyIds = useMemo(
    () =>
      Array.from(
        new Set(
          state.bookings
            .filter(
              (b) =>
                b.backendStatus === 'ACCEPTED' ||
                b.backendStatus === 'CONFIRMED',
            )
            .map((b) => b.journeyId),
        ),
      ),
    [state.bookings],
  );

  const activeBookingIds = useMemo(
    () =>
      state.bookings
        .filter(
          (b) =>
            b.backendStatus === 'PENDING' ||
            b.backendStatus === 'ACCEPTED' ||
            b.backendStatus === 'CONFIRMED',
        )
        .map((b) => b.id),
    [state.bookings],
  );

  const activeSosIds = useMemo(
    () => (state.sosSession?.incidentId ? [state.sosSession.incidentId] : []),
    [state.sosSession?.incidentId],
  );

  const { connectionStatus: realtimeStatus, liveLocationsByJourneyId } =
    usePassengerRealtime({
      enabled: isAuthenticatedUser,
      userId: currentUserId,
      journeyIds: activeJourneyIds,
      bookingIds: activeBookingIds,
      sosIncidentIds: activeSosIds,
      onBookingEvent: () => {
        void refreshBookings();
        void refreshNotifications();
      },
      onPaymentSucceeded: () => {
        void refreshBookings();
        void refreshNotifications();
      },
      onJourneyLifecycleEvent: () => {
        void refreshBookings();
      },
      onSosEvent: () => {
        void refreshSos();
      },
      onReconnect: () => {
        void refreshBookings();
        void refreshNotifications();
        void refreshSos();
      },
    });

  const recentSearches = useMemo(
    () =>
      state.recentStopIds
        .map((id) => CAMPUS_STOPS.find((stop) => stop.id === id))
        .filter((stop): stop is CampusStop => Boolean(stop)),
    [state.recentStopIds],
  );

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
        pickupCoordinates: prev.searchQuery.destinationCoordinates,
        destinationId: prev.searchQuery.pickupId,
        destinationName: prev.searchQuery.pickupName,
        destinationArea: prev.searchQuery.pickupArea,
        destinationCoordinates: prev.searchQuery.pickupCoordinates,
      },
    }));
  }, []);

  const recordRecentStop = useCallback((stopId: string) => {
    setState((prev) => ({
      ...prev,
      recentStopIds: [
        stopId,
        ...prev.recentStopIds.filter((id) => id !== stopId),
      ].slice(0, 6),
    }));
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

  const cacheSearchRides = useCallback((rides: readonly AvailableRide[]) => {
    setState((prev) => {
      const next = { ...prev.cachedRidesById };
      for (const r of rides) {
        next[r.id] = r;
      }
      return { ...prev, cachedRidesById: next };
    });
  }, []);

  const getRideById = useCallback(
    (rideId: string): AvailableRide | null =>
      state.cachedRidesById[rideId] ?? null,
    [state.cachedRidesById],
  );

  const fetchRideById = useCallback(
    async (
      rideId: string,
      signal?: AbortSignal,
    ): Promise<AvailableRide | null> => {
      const res = await passengerService.getJourneyRoute(rideId, signal);
      if (!res.ok || !res.ride) {
        return null;
      }
      const fetched = res.ride;
      setState((prev) => ({
        ...prev,
        cachedRidesById: {
          ...prev.cachedRidesById,
          [fetched.id]: prev.cachedRidesById[fetched.id]
            ? { ...fetched, driverName: prev.cachedRidesById[fetched.id]!.driverName, agencyDisplayName: prev.cachedRidesById[fetched.id]!.agencyDisplayName }
            : fetched,
        },
      }));
      return fetched;
    },
    [],
  );

  const getBookingById = useCallback(
    (bookingId: string): PassengerBooking | null =>
      state.bookings.find((b) => b.id === bookingId) ?? null,
    [state.bookings],
  );

  const getBookingByRequestId = useCallback(
    (requestId: string): PassengerBooking | null =>
      state.bookings.find((b) => b.requestId === requestId || b.id === requestId) ??
      null,
    [state.bookings],
  );

  const refreshBookingById = useCallback(
    async (
      bookingId: string,
      signal?: AbortSignal,
    ): Promise<PassengerBooking | null> => {
      const res = await passengerService.getBookingById(bookingId, signal);
      if (!res.ok || !res.booking) return null;
      const loaded = res.booking;
      setState((prev) => {
        const exists = prev.bookings.some((b) => b.id === loaded.id);
        return {
          ...prev,
          bookings: exists
            ? prev.bookings.map((b) => (b.id === loaded.id ? loaded : b))
            : [loaded, ...prev.bookings],
        };
      });
      return loaded;
    },
    [],
  );

  const requestRide = useCallback(
    async (ride: AvailableRide, idempotencyKey?: string) => {
      const res = await passengerService.createBooking({
        ride,
        searchQuery: state.searchQuery,
        idempotencyKey,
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
              'Unable to submit ride booking request. Please try again.',
          },
        }));

        emitAnimationEvent({
          eventId: `req-fail-${ride.id}-${Date.now()}`,
          type: 'RIDE_REQUEST_FAILED',
          title: 'Request Failed',
          subtitle:
            res.errorMessage ?? 'We could not create your booking request.',
          details: [
            { label: 'Service', value: ride.serviceName },
            { label: 'Route', value: ride.routeSummaryLabel },
          ],
          primaryActionLabel: 'Review Failure Details',
          autoDismissMs: 2800,
        });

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
        bookings: [
          createdBooking,
          ...prev.bookings.filter((b) => b.id !== createdBooking.id),
        ],
      }));

      emitAnimationEvent({
        eventId: `req-sent-${createdBooking.id}`,
        type: 'RIDE_REQUEST_SENT',
        title: 'Ride Request Sent',
        subtitle:
          'Seats temporarily held. Awaiting driver acceptance before checkout.',
        details: [
          { label: 'Ride', value: createdBooking.serviceName },
          {
            label: 'Route',
            value: `${createdBooking.pickupName} → ${createdBooking.destinationName}`,
          },
        ],
        primaryActionLabel: 'View Request Status',
        autoDismissMs: 2400,
      });

      return { ok: true, booking: createdBooking };
    },
    [emitAnimationEvent, state.searchQuery],
  );

  const retryFailedRideRequest = useCallback(async () => {
    const failed = state.failedAttempt;
    if (!failed) {
      return { ok: false, errorMessage: 'No failed request found to retry.' };
    }
    const ride = getRideById(failed.rideId) ?? (await fetchRideById(failed.rideId));
    if (!ride) {
      return { ok: false, errorMessage: 'Selected journey is no longer available.' };
    }
    return requestRide(ride);
  }, [fetchRideById, getRideById, requestRide, state.failedAttempt]);

  const cancelBooking = useCallback(
    async (
      bookingId: string,
      reason = 'Cancelled by passenger',
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const res = await passengerService.cancelBooking(bookingId, reason);
      if (!res.ok || !res.booking) {
        showToast({
          tone: 'error',
          title: 'Cancellation failed',
          message: res.errorMessage ?? 'Unable to cancel this booking.',
        });
        return { ok: false, errorMessage: res.errorMessage };
      }

      const updated = res.booking;
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === updated.id ? updated : b)),
      }));

      showToast({
        tone: 'info',
        title: 'Booking Cancelled',
        message: updated.cancellationRefundSummary?.eligibleForRefund
          ? `Refund eligibility (${updated.cancellationRefundSummary.refundPercentage}%) recorded.`
          : 'Your booking has been cancelled.',
      });

      return { ok: true };
    },
    [showToast],
  );

  const createPaymentOrder = useCallback(
    (bookingId: string, idempotencyKey?: string) =>
      passengerService.createPaymentOrder(bookingId, idempotencyKey),
    [],
  );

  const verifyRazorpayPayment = useCallback(
    async (input: {
      bookingId: string;
      paymentId: string;
      providerOrderId: string;
      providerPaymentId: string;
      signature: string;
    }): Promise<PaymentVerificationResult> => {
      const res = await passengerService.verifyRazorpayPayment({
        paymentId: input.paymentId,
        providerOrderId: input.providerOrderId,
        providerPaymentId: input.providerPaymentId,
        signature: input.signature,
      });

      await refreshBookingById(input.bookingId);

      if (res.ok && res.status === 'PAID') {
        emitAnimationEvent({
          eventId: `pay-ok-${input.bookingId}`,
          type: 'PAYMENT_SUCCESS',
          title: 'Payment Verified!',
          subtitle: 'Booking confirmed via ISHAARA ledger verification.',
          details: [
            { label: 'Amount', value: `₹${res.amountInr.toFixed(0)}` },
            {
              label: 'Transaction',
              value: res.transactionId ?? input.providerPaymentId,
            },
          ],
          primaryActionLabel: 'View Receipt',
          autoDismissMs: 2600,
        });
      }

      return res;
    },
    [emitAnimationEvent, refreshBookingById],
  );

  const pollPaymentAndBooking = useCallback(
    async (paymentId: string, bookingId: string) => {
      const payment = await passengerService.getPaymentById(paymentId);
      await refreshBookingById(bookingId);
      return payment;
    },
    [refreshBookingById],
  );

  const submitReview = useCallback(
    async (
      input: ReviewSubmissionInput,
    ): Promise<{ ok: boolean; error?: string }> => {
      const res = await passengerService.submitRating(input);
      if (!res.ok) {
        return { ok: false, error: res.errorMessage ?? 'Unable to submit review.' };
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
    [],
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  const rideHistoryEntries = useMemo<RideHistoryEntry[]>(
    () => state.bookings.map(mapBookingToHistoryEntry),
    [state.bookings],
  );

  const markNotificationRead = useCallback(async (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
    try {
      await passengerService.markNotificationRead(id);
    } catch {
      // Keep UI optimistic read safe or reload on next fetch
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unreadIds = state.notifications.filter((n) => !n.read).map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    await Promise.allSettled(
      unreadIds.map((id) => passengerService.markNotificationRead(id)),
    );
  }, [state.notifications]);

  const addSavedLocation = useCallback(
    (label: string, stopName: string, area: string) => {
      const cleanLabel = label.trim();
      const cleanStop = stopName.trim();
      if (!cleanLabel || !cleanStop) return;
      setState((prev) => ({
        ...prev,
        savedLocations: [
          ...prev.savedLocations,
          {
            id: `loc-${Date.now()}`,
            label: cleanLabel,
            stopName: cleanStop,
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

  const createSupportTicket = useCallback(
    async (input: SupportTicketFormInput) => {
      const res = await passengerService.createSupportTicket(input);
      if (res.ok && res.ticket) {
        const created = res.ticket;
        setState((prev) => ({
          ...prev,
          supportTickets: [
            created,
            ...prev.supportTickets.filter((t) => t.id !== created.id),
          ],
        }));
      }
      return res;
    },
    [],
  );

  const triggerSos = useCallback(
    async (params: {
      bookingId?: string;
      journeyId?: string;
      incidentType?: SosIncidentType;
      coordinates?: { latitude: number; longitude: number; accuracyMeters?: number };
      locationLabel?: string;
      description?: string;
    }) => {
      const res = await passengerService.triggerSos(params);
      if (!res.ok || !res.incident) {
        showToast({
          tone: 'error',
          title: 'SOS Request Failed',
          message:
            res.errorMessage ??
            'Could not create SOS incident record. Call local emergency services directly if in immediate danger.',
        });
        return { ok: false, errorMessage: res.errorMessage };
      }

      const session = mapSosIncidentToSession(
        res.incident,
        params.locationLabel,
      );
      setState((prev) => ({
        ...prev,
        resolvedSosSummary: null,
        sosSession: session,
      }));

      emitAnimationEvent({
        eventId: `sos-active-${res.incident.id}`,
        type: 'SOS_ACTIVATED',
        title: 'SOS Incident Recorded',
        subtitle:
          'Safety alert logged with ISHAARA Trust & Safety. External emergency services are NOT auto-dispatched unless configured.',
        details: [
          { label: 'Incident ID', value: res.incident.id },
          { label: 'Status', value: res.incident.status },
        ],
        primaryActionLabel: 'Open SOS Safety View',
        autoDismissMs: 2600,
      });

      return { ok: true, incidentId: res.incident.id };
    },
    [emitAnimationEvent, showToast],
  );

  const escalateSos = useCallback(
    async (incidentId: string, notes?: string) => {
      const res = await passengerService.escalateSos(incidentId, notes);
      if (!res.ok || !res.incident) {
        return { ok: false, errorMessage: res.errorMessage };
      }
      setState((prev) => ({
        ...prev,
        sosSession: mapSosIncidentToSession(res.incident!),
      }));
      return { ok: true };
    },
    [],
  );

  const value = useMemo<PassengerContextValue>(
    () => ({
      searchQuery: state.searchQuery,
      recentSearches,
      favoriteRideIds: state.favoriteRideIds,
      bookings: state.bookings,
      bookingsLoading: state.bookingsLoading,
      bookingsError: state.bookingsError,
      notifications: state.notifications,
      notificationsLoading: state.notificationsLoading,
      unreadNotificationsCount,
      rideHistoryEntries,
      savedLocations: state.savedLocations,
      supportTickets: state.supportTickets,
      sosSession: state.sosSession,
      resolvedSosSummary: state.resolvedSosSummary,
      liveLocationSharingActive: state.liveLocationSharingActive,
      customAvatarUrl: state.customAvatarUrl,
      failedAttempt: state.failedAttempt,
      realtimeStatus,
      liveLocationsByJourneyId,
      updateSearchQuery,
      swapSearchStops,
      recordRecentStop,
      clearRecentSearches,
      toggleFavoriteRide,
      cacheSearchRides,
      getRideById,
      fetchRideById,
      getBookingById,
      getBookingByRequestId,
      refreshBookings,
      refreshBookingById,
      requestRide,
      retryFailedRideRequest,
      cancelBooking,
      createPaymentOrder,
      verifyRazorpayPayment,
      pollPaymentAndBooking,
      submitReview,
      markNotificationRead,
      markAllNotificationsRead,
      refreshNotifications,
      addSavedLocation,
      removeSavedLocation,
      setCustomAvatarUrl,
      toggleLiveLocationSharing,
      refreshSupportTickets,
      createSupportTicket,
      triggerSos,
      escalateSos,
      refreshSos,
    }),
    [
      state,
      recentSearches,
      unreadNotificationsCount,
      rideHistoryEntries,
      realtimeStatus,
      liveLocationsByJourneyId,
      updateSearchQuery,
      swapSearchStops,
      recordRecentStop,
      clearRecentSearches,
      toggleFavoriteRide,
      cacheSearchRides,
      getRideById,
      fetchRideById,
      getBookingById,
      getBookingByRequestId,
      refreshBookings,
      refreshBookingById,
      requestRide,
      retryFailedRideRequest,
      cancelBooking,
      createPaymentOrder,
      verifyRazorpayPayment,
      pollPaymentAndBooking,
      submitReview,
      markNotificationRead,
      markAllNotificationsRead,
      refreshNotifications,
      addSavedLocation,
      removeSavedLocation,
      setCustomAvatarUrl,
      toggleLiveLocationSharing,
      refreshSupportTickets,
      createSupportTicket,
      triggerSos,
      escalateSos,
      refreshSos,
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
