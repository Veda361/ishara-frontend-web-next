import type { CampusStop, RideSearchQuery } from '../types';

export const CAMPUS_STOPS: readonly CampusStop[] = [
  {
    id: 'stop-srgi-campus',
    name: 'SRGI Campus',
    area: 'Jhansi, Uttar Pradesh',
    city: 'Jhansi',
    category: 'CAMPUS',
    latitude: 25.4924,
    longitude: 78.5792,
  },
  {
    id: 'stop-srgi-gate-1',
    name: 'SRGI Gate 1',
    area: 'SRGI Campus, Jhansi',
    city: 'Jhansi',
    category: 'GATE',
    latitude: 25.4908,
    longitude: 78.5776,
  },
  {
    id: 'stop-srgi-gate-2',
    name: 'SRGI Gate 2',
    area: 'Ambabai Road, Jhansi',
    city: 'Jhansi',
    category: 'GATE',
    latitude: 25.4882,
    longitude: 78.5748,
  },
  {
    id: 'stop-civil-lines',
    name: 'Civil Lines',
    area: 'Civil Lines, Jhansi',
    city: 'Jhansi',
    category: 'TRANSIT',
    latitude: 25.4534,
    longitude: 78.5675,
  },
  {
    id: 'stop-orchha-road',
    name: 'Orchha Road',
    area: 'Orchha Road, Jhansi',
    city: 'Jhansi',
    category: 'TRANSIT',
    latitude: 25.4192,
    longitude: 78.6095,
  },
  {
    id: 'stop-medical-college',
    name: 'Medical College',
    area: 'Medical College Gate, Jhansi',
    city: 'Jhansi',
    category: 'CAMPUS',
    latitude: 25.4547,
    longitude: 78.5988,
  },
  {
    id: 'stop-elite-chauraha',
    name: 'Elite Chauraha',
    area: 'Central Market, Jhansi',
    city: 'Jhansi',
    category: 'TRANSIT',
    latitude: 25.4484,
    longitude: 78.5685,
  },
  {
    id: 'stop-bhu-gate',
    name: 'BHU Gate',
    area: 'University Gate, Jhansi',
    city: 'Jhansi',
    category: 'GATE',
    latitude: 25.4358,
    longitude: 78.5542,
  },
];

export const DEFAULT_RECENT_SEARCH_IDS: readonly string[] = [
  'stop-srgi-campus',
  'stop-srgi-gate-1',
  'stop-civil-lines',
  'stop-orchha-road',
  'stop-medical-college',
];

export const SUGGESTED_STOP_IDS: readonly string[] = [
  'stop-srgi-gate-1',
  'stop-srgi-gate-2',
  'stop-elite-chauraha',
  'stop-civil-lines',
  'stop-medical-college',
];

export function formatDefaultDepartureDate(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

export const DEFAULT_SEARCH_QUERY: RideSearchQuery = {
  pickupId: 'stop-srgi-gate-1',
  pickupName: 'SRGI Gate 1',
  pickupArea: 'SRGI Campus, Jhansi',
  pickupCoordinates: { latitude: 25.4908, longitude: 78.5776 },
  destinationId: 'stop-bhu-gate',
  destinationName: 'BHU Gate',
  destinationArea: 'University Gate, Jhansi',
  destinationCoordinates: { latitude: 25.4358, longitude: 78.5542 },
  dateLabel: 'Today',
  timeSlotLabel: 'Leaving now',
  departureIso: undefined,
  passengersCount: 1,
};

export const REVIEW_FEEDBACK_TAGS: readonly string[] = [
  'Safe Driving',
  'On Time',
  'Polite',
  'Clean Vehicle',
  'Good Route',
];

