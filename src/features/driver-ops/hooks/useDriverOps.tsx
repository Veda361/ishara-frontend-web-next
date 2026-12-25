'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { APP_ROUTES } from '@/config/routes';
import {
  INITIAL_DRIVER_NOTIFICATIONS,
  INITIAL_PASSENGER_REQUESTS,
  INITIAL_TRUSTED_CONTACTS,
} from '../data/mockDriverOpsData';
import {
  createTrustedContactRecord,
  filterNotificationsForDriver,
  filterRequestsForDriver,
  validateTrustedContactInput,
} from '../services/driverOpsService';
import type {
  DriverCapabilities,
  DriverNotification,
  PassengerRequest,
  SosTriggerLog,
  TrustedContact,
} from '../types';
import {
  canAcceptPassengerRequest,
  getDriverCapabilities,
} from '../utils/driverCapabilities';

const DRIVER_OPS_STORAGE_KEY = 'ishara.driverOps.v1';

function getScopedDriverOpsKey(userId: string | null): string | null {
  return userId ? `${DRIVER_OPS_STORAGE_KEY}.${userId}` : null;
}

interface PersistedDriverOpsState {
  requests: PassengerRequest[];
  notifications: DriverNotification[];
  trustedContacts: TrustedContact[];
  sosLogs: SosTriggerLog[];
  isOnline: boolean;
  activeRouteOverride: string;
}

function createInitialOpsState(): PersistedDriverOpsState {
  return {
    requests: INITIAL_PASSENGER_REQUESTS,
    notifications: INITIAL_DRIVER_NOTIFICATIONS,
    trustedContacts: INITIAL_TRUSTED_CONTACTS,
    sosLogs: [],
    isOnline: true,
    activeRouteOverride: '',
  };
}

function parseTime12To24(timeLabel: string): string {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return '08:15';
  let hour = Number(match[1]);
  const minute = match[2] ?? '00';
  const meridiem = (match[3] ?? 'AM').toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${minute}`;
}

interface DriverOpsContextValue {
  hydrated: boolean;
  capabilities: DriverCapabilities;
  isOnline: boolean;
  activeRouteLabel: string;
  requests: readonly PassengerRequest[];
  acceptedRequests: readonly PassengerRequest[];
  pendingRequestsCount: number;
  notifications: readonly DriverNotification[];
  unreadNotificationsCount: number;
  trustedContacts: readonly TrustedContact[];
  sosLogs: readonly SosTriggerLog[];
  getRequestById: (requestId: string) => PassengerRequest | null;
  acceptRequest: (requestId: string) => Promise<{
    ok: boolean;
    tripId?: string;
    error?: string;
  }>;
  declineRequest: (
    requestId: string,
    reason?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  toggleOnline: () => void;
  updateProfileSummary: (input: {
    fullName: string;
    phoneNumber: string;
    activeRouteLabel: string;
  }) => { ok: boolean; error?: string };
  addTrustedContact: (
    name: string,
    relationship: string,
    phone: string,
  ) => { ok: boolean; error?: string };
  updateTrustedContact: (
    id: string,
    name: string,
    relationship: string,
    phone: string,
  ) => { ok: boolean; error?: string };
  deleteTrustedContact: (id: string) => void;
  logDemoSos: (
    locationLabel: string,
    locationSource: 'BROWSER_GEO' | 'UNAVAILABLE' | 'DEMO_FALLBACK',
  ) => SosTriggerLog;
}

const DriverOpsContext = createContext<DriverOpsContextValue | null>(null);

export function DriverOpsProvider({ children }: { children: React.ReactNode }) {
  const { user, sessionStatus } = useAuthSession();
  const { data: driverData, saveBasicDetails } = useDriverOnboarding();
  const { createTripFromDraft } = useTripCreation();
  const activeUserId =
    sessionStatus === 'authenticated' ? (user?.id ?? null) : null;
  const scopedStorageKey = getScopedDriverOpsKey(activeUserId);

  const [state, setState] = useState<PersistedDriverOpsState>(
    createInitialOpsState,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(false);
    try {
      // Remove legacy unscoped cache so switching accounts never leaks state.
      window.sessionStorage.removeItem(DRIVER_OPS_STORAGE_KEY);
      if (!scopedStorageKey) {
        setState(createInitialOpsState());
        return;
      }
      const raw = window.sessionStorage.getItem(scopedStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDriverOpsState>;
        if (parsed && typeof parsed === 'object') {
          const base = createInitialOpsState();
          setState({
            requests: Array.isArray(parsed.requests)
              ? parsed.requests
              : base.requests,
            notifications: Array.isArray(parsed.notifications)
              ? parsed.notifications
              : base.notifications,
            trustedContacts: Array.isArray(parsed.trustedContacts)
              ? parsed.trustedContacts
              : base.trustedContacts,
            sosLogs: Array.isArray(parsed.sosLogs) ? parsed.sosLogs : [],
            isOnline:
              typeof parsed.isOnline === 'boolean' ? parsed.isOnline : true,
            activeRouteOverride:
              typeof parsed.activeRouteOverride === 'string'
                ? parsed.activeRouteOverride
                : '',
          });
          return;
        }
      }
      setState(createInitialOpsState());
    } catch {
      // Ignore storage read failure in restricted contexts
    } finally {
      setHydrated(true);
    }
  }, [scopedStorageKey]);

  useEffect(() => {
    if (!hydrated || !scopedStorageKey) return;
    try {
      window.sessionStorage.setItem(
        scopedStorageKey,
        JSON.stringify(state),
      );
    } catch {
      // Ignore storage quota failure
    }
  }, [hydrated, scopedStorageKey, state]);

  const capabilities = useMemo(
    () => getDriverCapabilities(driverData),
    [driverData],
  );

  const requests = useMemo(
    () =>
      filterRequestsForDriver(
        state.requests,
        driverData.driverType ?? 'INDIVIDUAL',
        driverData.agencySelection?.agencyId,
      ),
    [
      state.requests,
      driverData.driverType,
      driverData.agencySelection?.agencyId,
    ],
  );

  const acceptedRequests = useMemo(
    () => requests.filter((req) => req.status === 'ACCEPTED'),
    [requests],
  );

  const pendingRequestsCount = useMemo(
    () =>
      requests.filter(
        (req) => req.status === 'NEW_REQUEST' || req.status === 'PENDING',
      ).length,
    [requests],
  );

  const notifications = useMemo(
    () =>
      filterNotificationsForDriver(
        state.notifications,
        driverData.driverType ?? 'INDIVIDUAL',
      ),
    [state.notifications, driverData.driverType],
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  const activeRouteLabel = useMemo(() => {
    if (state.activeRouteOverride.trim()) {
      return state.activeRouteOverride.trim();
    }
    if (
      driverData.driverType === 'AGENCY' &&
      driverData.agencySelection?.assignedRouteLabel
    ) {
      return driverData.agencySelection.assignedRouteLabel;
    }
    return 'St. Xavier School Route';
  }, [
    state.activeRouteOverride,
    driverData.driverType,
    driverData.agencySelection?.assignedRouteLabel,
  ]);

  const getRequestById = useCallback(
    (requestId: string): PassengerRequest | null =>
      requests.find((req) => req.id === requestId) ?? null,
    [requests],
  );

  const acceptRequest = useCallback(
    async (
      requestId: string,
    ): Promise<{ ok: boolean; tripId?: string; error?: string }> => {
      const target = state.requests.find((r) => r.id === requestId);
      if (!target) {
        return { ok: false, error: 'Passenger request was not found.' };
      }

      const permission = canAcceptPassengerRequest(target, driverData);
      if (!permission.allowed) {
        return { ok: false, error: permission.reason };
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const created = await createTripFromDraft({
        pickup: {
          name: target.pickupName,
          address: target.pickupAddress,
        },
        drop: {
          name: target.dropName,
          address: target.dropAddress,
        },
        departureDate: todayIso,
        departureTime: parseTime12To24(target.estimatedPickupTime),
        passengerCategory: 'STUDENTS',
        routePreference: 'AUTO',
        instructions: `Passenger: ${target.passengerName} (${target.passengerCountLabel}). ${target.additionalNotes}`,
      });

      if (!created.ok || !created.trip) {
        return {
          ok: false,
          error: created.error ?? 'Could not add passenger to your route.',
        };
      }

      const acceptedTripId = created.trip.id;

      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'ACCEPTED',
                linkedTripId: acceptedTripId,
              }
            : item,
        ),
        notifications: [
          {
            id: `notif-accept-${Date.now()}`,
            category: 'RIDES',
            group: 'TODAY',
            groupDateLabel: 'Today',
            iconKey: 'check',
            iconTone: 'green',
            title: `Ride accepted: ${target.passengerName}`,
            description: `Added to active route ${acceptedTripId}. Pickup at ${target.pickupName}.`,
            routeHint: `${target.pickupName} → ${target.dropName}`,
            timeLabel: 'Just now',
            read: false,
            highlightSurface: true,
            actionHref: APP_ROUTES.driver.tripReady(acceptedTripId),
          },
          ...prev.notifications,
        ],
      }));

      return { ok: true, tripId: acceptedTripId };
    },
    [createTripFromDraft, driverData, state.requests],
  );

  const declineRequest = useCallback(
    async (
      requestId: string,
      reason?: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = state.requests.find((r) => r.id === requestId);
      if (!target) {
        return { ok: false, error: 'Passenger request was not found.' };
      }
      if (target.status === 'ACCEPTED') {
        return {
          ok: false,
          error: 'Accepted rides cannot be declined here.',
        };
      }
      if (target.status === 'DECLINED') {
        return { ok: false, error: 'This request has already been declined.' };
      }

      const trimmedReason = reason?.trim() || 'Route capacity or timing conflict';

      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((item) =>
          item.id === requestId
            ? { ...item, status: 'DECLINED', declineReason: trimmedReason }
            : item,
        ),
        notifications: [
          {
            id: `notif-decline-${Date.now()}`,
            category: 'PASSENGERS',
            group: 'TODAY',
            groupDateLabel: 'Today',
            iconKey: 'clock',
            iconTone: 'amber',
            title: `Request declined: ${target.passengerName}`,
            description: `Reason: ${trimmedReason}`,
            routeHint: `${target.pickupName} → ${target.dropName}`,
            timeLabel: 'Just now',
            read: false,
            actionHref: APP_ROUTES.driver.requests,
          },
          ...prev.notifications,
        ],
      }));

      return { ok: true };
    },
    [state.requests],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === notificationId
          ? { ...item, read: true, highlightSurface: false }
          : item,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        !item.agencyOnly || driverData.driverType === 'AGENCY'
          ? { ...item, read: true, highlightSurface: false }
          : item,
      ),
    }));
  }, [driverData.driverType]);

  const toggleOnline = useCallback(() => {
    setState((prev) => ({ ...prev, isOnline: !prev.isOnline }));
  }, []);

  const updateProfileSummary = useCallback(
    (input: {
      fullName: string;
      phoneNumber: string;
      activeRouteLabel: string;
    }): { ok: boolean; error?: string } => {
      if (input.fullName.trim().length < 2) {
        return { ok: false, error: 'Driver name must be at least 2 characters.' };
      }
      const digits = input.phoneNumber.replace(/\D/g, '');
      if (digits.length < 10) {
        return { ok: false, error: 'Enter a valid 10-digit mobile number.' };
      }
      if (input.activeRouteLabel.trim().length < 3) {
        return { ok: false, error: 'Enter an assigned or primary route name.' };
      }

      saveBasicDetails({
        ...driverData.basicDetails,
        fullName: input.fullName.trim(),
        mobileNumber: digits.slice(-10),
      });

      setState((prev) => ({
        ...prev,
        activeRouteOverride: input.activeRouteLabel.trim(),
      }));

      return { ok: true };
    },
    [driverData.basicDetails, saveBasicDetails],
  );

  const addTrustedContact = useCallback(
    (name: string, relationship: string, phone: string) => {
      const error = validateTrustedContactInput(name, relationship, phone);
      if (error) return { ok: false, error };
      const record = createTrustedContactRecord(name, relationship, phone);
      setState((prev) => ({
        ...prev,
        trustedContacts: [...prev.trustedContacts, record],
      }));
      return { ok: true };
    },
    [],
  );

  const updateTrustedContact = useCallback(
    (id: string, name: string, relationship: string, phone: string) => {
      const error = validateTrustedContactInput(name, relationship, phone);
      if (error) return { ok: false, error };
      setState((prev) => ({
        ...prev,
        trustedContacts: prev.trustedContacts.map((c) =>
          c.id === id
            ? {
                ...c,
                name: name.trim(),
                relationship: relationship.trim(),
                phone: phone.trim(),
              }
            : c,
        ),
      }));
      return { ok: true };
    },
    [],
  );

  const deleteTrustedContact = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      trustedContacts: prev.trustedContacts.filter((c) => c.id !== id),
    }));
  }, []);

  const logDemoSos = useCallback(
    (
      locationLabel: string,
      locationSource: 'BROWSER_GEO' | 'UNAVAILABLE' | 'DEMO_FALLBACK',
    ): SosTriggerLog => {
      const entry: SosTriggerLog = {
        id: `sos-demo-${Date.now()}`,
        triggeredAtIso: new Date().toISOString(),
        locationLabel,
        locationSource,
        note: 'Frontend prototype demonstration only. No live emergency service was contacted.',
      };

      setState((prev) => ({
        ...prev,
        sosLogs: [entry, ...prev.sosLogs],
        notifications: [
          {
            id: `notif-sos-${Date.now()}`,
            category: 'ALERTS',
            group: 'TODAY',
            groupDateLabel: 'Today',
            iconKey: 'alert',
            iconTone: 'red',
            title: 'SOS alert (Demo Practice)',
            description: `Demo SOS triggered near ${locationLabel}. Prototype mode — no real alert transmitted.`,
            timeLabel: 'Just now',
            read: false,
            actionHref: APP_ROUTES.driver.sos,
          },
          ...prev.notifications,
        ],
      }));

      return entry;
    },
    [],
  );

  const value = useMemo<DriverOpsContextValue>(
    () => ({
      hydrated,
      capabilities,
      isOnline: state.isOnline,
      activeRouteLabel,
      requests,
      acceptedRequests,
      pendingRequestsCount,
      notifications,
      unreadNotificationsCount,
      trustedContacts: state.trustedContacts,
      sosLogs: state.sosLogs,
      getRequestById,
      acceptRequest,
      declineRequest,
      markNotificationRead,
      markAllNotificationsRead,
      toggleOnline,
      updateProfileSummary,
      addTrustedContact,
      updateTrustedContact,
      deleteTrustedContact,
      logDemoSos,
    }),
    [
      hydrated,
      capabilities,
      state.isOnline,
      state.trustedContacts,
      state.sosLogs,
      activeRouteLabel,
      requests,
      acceptedRequests,
      pendingRequestsCount,
      notifications,
      unreadNotificationsCount,
      getRequestById,
      acceptRequest,
      declineRequest,
      markNotificationRead,
      markAllNotificationsRead,
      toggleOnline,
      updateProfileSummary,
      addTrustedContact,
      updateTrustedContact,
      deleteTrustedContact,
      logDemoSos,
    ],
  );

  return (
    <DriverOpsContext.Provider value={value}>
      {children}
    </DriverOpsContext.Provider>
  );
}

export function useDriverOps() {
  const ctx = useContext(DriverOpsContext);
  if (!ctx) {
    throw new Error('useDriverOps must be used inside DriverOpsProvider.');
  }
  return ctx;
}
