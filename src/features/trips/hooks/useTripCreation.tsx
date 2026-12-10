'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createEmptyTripDraft, TRIPS_STORAGE_KEY } from '@/features/trips/constants';
import { tripMockService } from '@/features/trips/services/trip-mock.service';
import type {
  Trip,
  TripConfirmationState,
  TripDraftInput,
  TripSourceMode,
  TripStatus,
} from '@/features/trips/types';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';

interface PersistedTripsState {
  draft: TripDraftInput;
  confirmationState: TripConfirmationState;
  sourceMode: TripSourceMode;
  transcript: string;
  demoDistanceKm: string;
  trips: Trip[];
}

interface TripsContextValue {
  draft: TripDraftInput;
  confirmationState: TripConfirmationState;
  sourceMode: TripSourceMode;
  transcript: string;
  demoDistanceKm: string;
  trips: readonly Trip[];
  hydrated: boolean;
  setVoiceDetectedDraft: (params: {
    draft: TripDraftInput;
    transcript: string;
    demoDistanceKm: string;
  }) => void;
  updateConfirmedDraft: (nextDraft: TripDraftInput, mode?: TripSourceMode) => void;
  createTripFromDraft: (overrideDraft?: TripDraftInput) => Promise<{
    ok: boolean;
    trip?: Trip;
    error?: string;
  }>;
  getTripById: (tripId: string) => Trip | null;
  updateTripStatus: (tripId: string, status: TripStatus) => Promise<void>;
  resetDraft: () => void;
}

const TripsContext = createContext<TripsContextValue | null>(null);

function createInitialPersistedState(): PersistedTripsState {
  return {
    draft: createEmptyTripDraft(),
    confirmationState: 'NONE',
    sourceMode: 'VOICE',
    transcript: '',
    demoDistanceKm: '5.8 km',
    trips: [],
  };
}

export function TripsProvider({ children }: { children: React.ReactNode }) {
  const { data: driverData } = useDriverOnboarding();
  const [state, setState] = useState<PersistedTripsState>(
    createInitialPersistedState,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(TRIPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedTripsState>;
        if (parsed && typeof parsed === 'object') {
          const base = createInitialPersistedState();
          setState({
            ...base,
            ...parsed,
            draft: { ...base.draft, ...parsed.draft },
            trips: Array.isArray(parsed.trips) ? parsed.trips : [],
          });
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  const persist = useCallback(
    (updater: (prev: PersistedTripsState) => PersistedTripsState) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          window.sessionStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    },
    [],
  );

  const setVoiceDetectedDraft = useCallback(
    (params: {
      draft: TripDraftInput;
      transcript: string;
      demoDistanceKm: string;
    }) => {
      persist((prev) => ({
        ...prev,
        draft: params.draft,
        transcript: params.transcript,
        demoDistanceKm: params.demoDistanceKm,
        sourceMode: 'VOICE',
        confirmationState: 'DETECTED_UNCONFIRMED',
      }));
    },
    [persist],
  );

  const updateConfirmedDraft = useCallback(
    (nextDraft: TripDraftInput, mode?: TripSourceMode) => {
      persist((prev) => ({
        ...prev,
        draft: nextDraft,
        sourceMode: mode ?? prev.sourceMode,
        confirmationState: 'CONFIRMED',
      }));
    },
    [persist],
  );

  const createTripFromDraft = useCallback(
    async (overrideDraft?: TripDraftInput) => {
      const effectiveDraft = overrideDraft ?? state.draft;
      const driverType = driverData.driverType ?? 'INDIVIDUAL';
      const vehicleLabel =
        driverType === 'AGENCY'
          ? driverData.agencySelection?.assignedVehicleLabel ??
            'Agency Assigned Shuttle'
          : driverData.individualVehicleDetails.registrationNumber ||
            'Personal Shuttle';

      const res = await tripMockService.createTrip(effectiveDraft, {
        driverId: driverData.basicDetails.mobileNumber || 'mock-driver-01',
        driverName: driverData.basicDetails.fullName || 'Campus Driver',
        driverType,
        agencyName:
          driverType === 'AGENCY'
            ? driverData.agencySelection?.agencyName
            : undefined,
        vehicleLabel,
        sourceMode: state.sourceMode,
        transcript: state.transcript || undefined,
        demoDistanceKm: state.demoDistanceKm,
      });

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Failed to create trip.',
        };
      }

      const createdTrip = res.data;
      persist((prev) => ({
        ...prev,
        draft: effectiveDraft,
        confirmationState: 'CONFIRMED',
        trips: [createdTrip, ...prev.trips],
      }));

      return { ok: true, trip: createdTrip };
    },
    [
      driverData,
      persist,
      state.demoDistanceKm,
      state.draft,
      state.sourceMode,
      state.transcript,
    ],
  );

  const getTripById = useCallback(
    (tripId: string): Trip | null => {
      return state.trips.find((t) => t.id === tripId) ?? null;
    },
    [state.trips],
  );

  const updateTripStatus = useCallback(
    async (tripId: string, status: TripStatus) => {
      const res = await tripMockService.updateTripStatus(tripId, status);
      if (!res.ok) return;
      persist((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId ? { ...t, status } : t,
        ),
      }));
    },
    [persist],
  );

  const resetDraft = useCallback(() => {
    persist((prev) => ({
      ...prev,
      draft: createEmptyTripDraft(),
      confirmationState: 'NONE',
      transcript: '',
      demoDistanceKm: '5.8 km',
    }));
  }, [persist]);

  const value = useMemo<TripsContextValue>(
    () => ({
      draft: state.draft,
      confirmationState: state.confirmationState,
      sourceMode: state.sourceMode,
      transcript: state.transcript,
      demoDistanceKm: state.demoDistanceKm,
      trips: state.trips,
      hydrated,
      setVoiceDetectedDraft,
      updateConfirmedDraft,
      createTripFromDraft,
      getTripById,
      updateTripStatus,
      resetDraft,
    }),
    [
      state,
      hydrated,
      setVoiceDetectedDraft,
      updateConfirmedDraft,
      createTripFromDraft,
      getTripById,
      updateTripStatus,
      resetDraft,
    ],
  );

  return (
    <TripsContext.Provider value={value}>{children}</TripsContext.Provider>
  );
}

export function useTripCreation(): TripsContextValue {
  const ctx = useContext(TripsContext);
  if (!ctx) {
    throw new Error('useTripCreation must be used inside TripsProvider.');
  }
  return ctx;
}

