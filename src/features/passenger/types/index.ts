export interface CampusStop {
  id: string;
  name: string;
  area: string;
  city: string;
  category: 'CAMPUS' | 'GATE' | 'TRANSIT';
}

export interface RideSearchQuery {
  pickupId: string;
  pickupName: string;
  pickupArea: string;
  destinationId: string;
  destinationName: string;
  destinationArea: string;
  dateLabel: string;
  timeSlotLabel: string;
  passengersCount: number;
}

export type RideFilterChip = 'ALL' | 'PRICE' | 'TIME' | 'NEARBY';

export type RideSortOption =
  | 'NEAREST'
  | 'LOWEST_PRICE'
  | 'EARLIEST'
  | 'HIGHEST_RATED';

export type AvailableRideStatus = 'ACTIVE' | 'STARTING_SOON' | 'FULL';

export interface RideStopSchedule {
  stopId: string;
  stopName: string;
  locationLabel: string;
  arrivalTimeLabel: string;
  offsetLabel: string;
  isCurrentStop?: boolean;
  boardingRole?: 'BOARD_HERE' | 'DROP_HERE' | 'INTERMEDIATE';
}

export interface FareBreakdown {
  baseFareInr: number;
  convenienceFeeInr: number;
  totalInr: number;
  authoritativeSource: 'BACKEND_API' | 'MOCK_ADAPTER';
  formulaNote: string;
}

export interface AvailableRide {
  id: string;
  serviceName: string;
  vehicleCategory: 'SHUTTLE' | 'AUTO' | 'DIRECT_BUS';
  vehicleImage: string;
  galleryImages: readonly string[];
  driverName: string;
  driverAvatar: string;
  driverRating: number;
  reviewCount: number;
  status: AvailableRideStatus;
  fareInr: number;
  convenienceFeeInr: number;
  arrivalMinutes: number;
  arrivalLabel: string;
  distanceAwayKm: number;
  distanceAwayLabel: string;
  routeSummaryLabel: string;
  estimatedDurationMin: number;
  totalDistanceKm: number;
  availableSeats: number;
  totalSeats: number;
  routeProgressRatio: number;
  hasLiveTracking: boolean;
  trustIndicators?: {
    safeVerifiedBy?: string;
    studentsPreferred?: boolean;
    punctualityLabel?: string;
  };
  stops: readonly RideStopSchedule[];
}

export type RideSearchErrorKind =
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface RideSearchResult {
  ok: boolean;
  rides: AvailableRide[];
  errorKind?: RideSearchErrorKind;
  errorMessage?: string;
  isMock: boolean;
}

export type PassengerBookingStatus =
  | 'REQUEST_SENT'
  | 'DRIVER_ACCEPTED'
  | 'DRIVER_ARRIVING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REQUEST_FAILED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export type PaymentMethodOption =
  | 'UPI'
  | 'WALLET'
  | 'CARD'
  | 'NET_BANKING'
  | 'CASH';

export interface PassengerBooking {
  id: string;
  requestId: string;
  rideId: string;
  serviceName: string;
  vehicleImage: string;
  driverName: string;
  driverAvatar: string;
  driverRating: number;
  reviewCount: number;
  pickupName: string;
  destinationName: string;
  dateLabel: string;
  departureTimeRangeLabel: string;
  distanceKm: number;
  durationMin: number;
  seatsBooked: number;
  status: PassengerBookingStatus;
  paymentStatus: PaymentStatus;
  fareBreakdown: FareBreakdown;
  paymentMethod?: PaymentMethodOption;
  paymentMethodLabel?: string;
  transactionId?: string;
  bookingReference?: string;
  requestedAtLabel: string;
  failureReason?: string;
  reviewSubmitted?: boolean;
  reviewRating?: number;
  reviewTags?: readonly string[];
  reviewComment?: string;
}

export interface PaymentVerificationResult {
  ok: boolean;
  status: PaymentStatus;
  transactionId?: string;
  bookingReference?: string;
  paymentMethodLabel?: string;
  errorMessage?: string;
  isMock: boolean;
}

export interface ReviewSubmissionInput {
  bookingId: string;
  rating: number;
  tags: readonly string[];
  comment: string;
}

export type PassengerNotificationCategory =
  | 'ALL'
  | 'RIDE_UPDATES'
  | 'ACCOUNT'
  | 'SYSTEM';

export type PassengerNotificationGroup = 'TODAY' | 'EARLIER' | 'THIS_MONTH';

export interface PassengerNotification {
  id: string;
  category: Exclude<PassengerNotificationCategory, 'ALL'>;
  group: PassengerNotificationGroup;
  iconKey:
    | 'bus'
    | 'alert'
    | 'megaphone'
    | 'star'
    | 'settings'
    | 'card'
    | 'failed';
  tone: 'blue' | 'green' | 'red' | 'violet' | 'amber' | 'neutral';
  title: string;
  description: string;
  timeLabel: string;
  read: boolean;
  destinationHref: string;
}

export type RideHistoryFilterTab =
  | 'ALL'
  | 'COMPLETED'
  | 'PENDING'
  | 'CANCELLED';

export type RideHistoryPeriod =
  | 'THIS_WEEK'
  | 'LAST_MONTH'
  | 'OLDER_MONTHS';

export interface RideHistoryEntry {
  id: string;
  rideId: string;
  bookingId?: string;
  dayNumber: string;
  monthLabel: string;
  period: RideHistoryPeriod;
  periodHeading: string;
  sourceName: string;
  destinationName: string;
  departureTimeLabel: string;
  arrivalTimeLabel: string;
  durationMin: number;
  vehicleImage: string;
  vehicleRegistration: string;
  fareInr: number;
  status: Exclude<RideHistoryFilterTab, 'ALL'>;
  destinationHref: string;
}

export interface SavedLocationItem {
  id: string;
  label: string;
  stopName: string;
  area: string;
  tag: 'HOME' | 'COLLEGE' | 'FREQUENT';
}

export interface PassengerSafetyIssueReport {
  id: string;
  bookingId?: string;
  category: string;
  description: string;
  submittedAtIso: string;
}

export interface SosTimelineStepItem {
  id: string;
  title: string;
  subtitle: string;
  timestampLabel: string;
  completed: boolean;
}

export interface PassengerSosSession {
  active: boolean;
  sosId: string;
  startedAtMs: number;
  contactsNotifiedCount: number;
  driverName: string | null;
  rideId: string | null;
  pickupName: string;
  destinationName: string;
  distanceLabel: string;
  locationLabel: string;
  locationSource: 'BROWSER_GPS' | 'UNAVAILABLE_DEMO';
  events: readonly SosTimelineStepItem[];
}

export interface ResolvedSosSummary {
  sosId: string;
  triggeredAtLabel: string;
  durationLabel: string;
  locationLabel: string;
  contactsNotifiedCount: number;
  driverName: string;
  supportTeamLabel: string;
}


