import type {
  PassengerCategory,
  RoutePreference,
  TripDraftInput,
  VoiceSuggestionItem,
} from '@/features/trips/types';

export const TRIPS_STORAGE_KEY = 'ishaara.driver.trips.session.v1';

export const PASSENGER_CATEGORY_LABELS: Record<PassengerCategory, string> = {
  STUDENTS: 'Students',
  STAFF: 'Staff',
  GENERAL: 'General Commuters',
};

export const ROUTE_PREFERENCE_LABELS: Record<RoutePreference, string> = {
  AUTO: 'Auto (Best)',
  FASTEST: 'Fastest Route',
  SHORTEST: 'Shortest Distance',
};

export function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0] ?? '2026-12-09';
}

export function createEmptyTripDraft(): TripDraftInput {
  return {
    pickup: { name: '', address: '' },
    drop: { name: '', address: '' },
    departureDate: getTodayIsoDate(),
    departureTime: '08:00',
    passengerCategory: 'STUDENTS',
    routePreference: 'AUTO',
    instructions: '',
  };
}

export const VOICE_SUGGESTIONS: readonly VoiceSuggestionItem[] = [
  {
    id: 'sug-st-xavier-bu',
    icon: 'pin',
    command:
      'Create a trip from St. Xavier School to Bundelkhand University at 8 AM for students.',
    parsedDraft: {
      pickup: { name: 'St. Xavier School', address: 'Jhansi, Civil Lines' },
      drop: { name: 'Bundelkhand University', address: 'Jhansi, Banda Road' },
      departureTime: '08:00',
      passengerCategory: 'STUDENTS',
      routePreference: 'AUTO',
      instructions: 'Morning campus pickup at school main gate (Demo)',
    },
    demoDistanceKm: '5.8 km',
  },
  {
    id: 'sug-morning-civil-lines',
    icon: 'clock',
    command: 'Add a morning trip at 7:30 AM via Civil Lines.',
    parsedDraft: {
      pickup: { name: 'Civil Lines Bus Stand', address: 'Jhansi, Civil Lines' },
      drop: { name: 'SRGI Campus Gate 1', address: 'Jhansi, Ambabai Road' },
      departureTime: '07:30',
      passengerCategory: 'STUDENTS',
      routePreference: 'FASTEST',
      instructions: 'Via Civil Lines transit stop (Demo)',
    },
    demoDistanceKm: '4.2 km',
  },
  {
    id: 'sug-return-evening',
    icon: 'repeat',
    command: 'Create a return trip in the evening.',
    parsedDraft: {
      pickup: { name: 'Bundelkhand University', address: 'Jhansi, Banda Road' },
      drop: { name: 'St. Xavier School', address: 'Jhansi, Civil Lines' },
      departureTime: '17:30',
      passengerCategory: 'GENERAL',
      routePreference: 'SHORTEST',
      instructions: 'Evening return shuttle (Demo)',
    },
    demoDistanceKm: '5.8 km',
  },
  {
    id: 'sug-medical-station',
    icon: 'bus',
    command:
      'Create an afternoon shuttle from Medical College to Railway Station at 2 PM.',
    parsedDraft: {
      pickup: { name: 'MLB Medical College', address: 'Jhansi, Kanpur Road' },
      drop: { name: 'Jhansi Junction', address: 'Jhansi, Station Road' },
      departureTime: '14:00',
      passengerCategory: 'GENERAL',
      routePreference: 'FASTEST',
      instructions: 'Afternoon campus connector (Demo)',
    },
    demoDistanceKm: '6.4 km',
  },
  {
    id: 'sug-staff-morning',
    icon: 'clock',
    command:
      'Schedule a staff shuttle from Elite Crossing to Main Campus at 9 AM.',
    parsedDraft: {
      pickup: { name: 'Elite Crossing', address: 'Jhansi, Elite Chauraha' },
      drop: { name: 'Main University Campus', address: 'Jhansi, Campus Road' },
      departureTime: '09:00',
      passengerCategory: 'STAFF',
      routePreference: 'AUTO',
      instructions: 'Faculty & staff morning shuttle (Demo)',
    },
    demoDistanceKm: '4.9 km',
  },
];

