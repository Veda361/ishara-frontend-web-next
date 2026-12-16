import type { Coordinates } from '@ishaara/shared-types';
import type { DriverType } from '@/features/driver-onboarding/types';

export type TripStatus =
  | 'DRAFT'
  | 'CREATED'
  | 'READY'
  | 'NAVIGATION_STARTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PassengerCategory = 'STUDENTS' | 'STAFF' | 'GENERAL';

export type RoutePreference = 'FASTEST' | 'SHORTEST' | 'AUTO';

export type VoiceRecognitionState =
  | 'IDLE'
  | 'LISTENING'
  | 'PROCESSING'
  | 'RECOGNIZED'
  | 'ERROR';

export type TripSourceMode = 'VOICE' | 'MANUAL';

export type TripConfirmationState =
  | 'NONE'
  | 'DETECTED_UNCONFIRMED'
  | 'CONFIRMED';

export interface TripLocation {
  name: string;
  address: string;
  coordinates?: Coordinates;
}

export interface TripDraftInput {
  pickup: TripLocation;
  drop: TripLocation;
  departureDate: string;
  departureTime: string;
  passengerCategory: PassengerCategory;
  routePreference: RoutePreference;
  instructions: string;
}

export interface Trip {
  id: string;
  driverId: string;
  driverName: string;
  driverType: DriverType;
  agencyName?: string;
  vehicleLabel: string;
  pickup: TripLocation;
  drop: TripLocation;
  departureDate: string;
  departureTime: string;
  passengerCategory: PassengerCategory;
  routePreference: RoutePreference;
  estimatedDistanceKm: string;
  instructions: string;
  status: TripStatus;
  sourceMode: TripSourceMode;
  transcript?: string;
  backendJourneyId?: string;
  createdAt: string;
  isMockTrip: boolean;
}

export interface VoiceSuggestionItem {
  id: string;
  icon: 'pin' | 'clock' | 'repeat' | 'bus';
  command: string;
  parsedDraft: Partial<TripDraftInput>;
  demoDistanceKm: string;
}

