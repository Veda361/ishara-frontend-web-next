import type { DriverType } from '@/features/driver-onboarding/types';
import type {
  Trip,
  TripDraftInput,
  TripSourceMode,
  TripStatus,
} from '@/features/trips/types';

export interface TripServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  isMock: boolean;
}

export interface CreateTripContext {
  driverId: string;
  driverName: string;
  driverType: DriverType;
  agencyName?: string;
  vehicleLabel: string;
  sourceMode: TripSourceMode;
  transcript?: string;
  demoDistanceKm?: string;
}

export interface TripService {
  readonly isMockService: boolean;
  createTrip(
    draft: TripDraftInput,
    context: CreateTripContext,
  ): Promise<TripServiceResult<Trip>>;
  updateTripStatus(
    tripId: string,
    status: TripStatus,
  ): Promise<TripServiceResult<{ tripId: string; status: TripStatus }>>;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function generateMockTripId(): string {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  return `TRP-${randomCode}`;
}

/**
 * Isolated frontend-only mock trip service.
 * Replace with real backend REST/GraphQL trip APIs without changing UI screens.
 */
export const tripMockService: TripService = {
  isMockService: true,

  async createTrip(draft, context) {
    await wait(450);

    if (!draft.pickup.name.trim() || !draft.drop.name.trim()) {
      return {
        ok: false,
        isMock: true,
        error: 'Pickup and drop locations are required to create a trip.',
      };
    }

    const trip: Trip = {
      id: generateMockTripId(),
      driverId: context.driverId,
      driverName: context.driverName,
      driverType: context.driverType,
      agencyName: context.agencyName,
      vehicleLabel: context.vehicleLabel,
      pickup: draft.pickup,
      drop: draft.drop,
      departureDate: draft.departureDate,
      departureTime: draft.departureTime,
      passengerCategory: draft.passengerCategory,
      routePreference: draft.routePreference,
      estimatedDistanceKm: context.demoDistanceKm ?? '5.8 km',
      instructions: draft.instructions,
      status: 'READY',
      sourceMode: context.sourceMode,
      transcript: context.transcript,
      createdAt: new Date().toISOString(),
      isMockTrip: true,
    };

    return {
      ok: true,
      isMock: true,
      data: trip,
    };
  },

  async updateTripStatus(tripId, status) {
    await wait(220);
    return {
      ok: true,
      isMock: true,
      data: { tripId, status },
    };
  },
};

