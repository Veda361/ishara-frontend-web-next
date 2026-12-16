import type {
  BookingDto,
  BookingStatus,
  Coordinates,
  GeoJsonLineStringDto,
  JourneyProviderType,
  JourneyTrackingStateDto,
  LocationHistoryPointDto,
  MatchedJourneyResultDto,
  NotificationPreferenceDto,
  PaymentStatus as BackendPaymentStatus,
  PaymentTransactionDto,
  PushDeviceTokenDto,
  RatingDto,
  SosIncidentDto,
  SosIncidentStatus,
  SosIncidentType,
  SupportTicketCategory,
  SupportTicketDetailDto,
  SupportTicketDto,
  SupportTicketPriority,
  VehicleCategory,
} from '@ishaara/shared-types';

export interface CampusStop {
  id: string;
  name: string;
  area: string;
  city: string;
  category: 'CAMPUS' | 'GATE' | 'TRANSIT';
  latitude: number;
  longitude: number;
}

export interface RideSearchQuery {
  pickupId: string;
  pickupName: string;
  pickupArea: string;
  pickupCoordinates: Coordinates;
  destinationId: string;
  destinationName: string;
  destinationArea: string;
  destinationCoordinates: Coordinates;
  dateLabel: string;
  timeSlotLabel: string;
  departureIso?: string;
  passengersCount: number;
  vehicleCategories?: VehicleCategory[];
  maxFarePerSeatMinor?: number;
}

export type RideFilterChip = 'ALL' | 'PRICE' | 'TIME' | 'NEARBY' | 'INDIVIDUAL' | 'AGENCY';

export type RideSortOption =
  | 'NEAREST'
  | 'EARLIEST'
  | 'LOWEST_FARE'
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
  seatsCount: number;
  totalInr: number;
  currency: string;
}

export interface AvailableRide {
  id: string;
  providerType: JourneyProviderType;
  agencyDisplayName: string | null;
  serviceName: string;
  vehicleCategory: 'SHUTTLE' | 'AUTO' | 'VAN' | VehicleCategory;
  vehicleLabel: string;
  vehicleImage: string;
  galleryImages: readonly string[];
  driverName: string;
  driverAvatar: string;
  driverRating: number | null;
  reviewCount: number;
  status: AvailableRideStatus;
  fareInr: number;
  convenienceFeeInr: number;
  farePerSeatMinor: number;
  currency: string;
  departureTimeIso: string;
  estimatedArrivalIso: string | null;
  arrivalMinutes: number;
  arrivalLabel: string;
  distanceAwayKm: number;
  distanceAwayLabel: string;
  routeSummaryLabel: string;
  originLabel: string;
  destinationLabel: string;
  estimatedDurationMin: number;
  totalDistanceKm: number;
  availableSeats: number;
  totalSeats: number;
  routeProgressRatio: number;
  hasLiveTracking: boolean;
  compatibilityTier?: MatchedJourneyResultDto['matching']['compatibilityTier'];
  additionalDistanceMeters?: number | null;
  additionalDurationSeconds?: number | null;
  routingProviderName?: string | null;
  routeGeometry?: GeoJsonLineStringDto | null;
  trustIndicators: {
    safeVerifiedBy: string;
    studentsPreferred: boolean;
    punctualityLabel: string;
  };
  stops: readonly RideStopSchedule[];
}

export type RideSearchErrorKind =
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'ROUTING_UNAVAILABLE'
  | 'NO_RESULTS';

export interface RideSearchResult {
  ok: boolean;
  rides: readonly AvailableRide[];
  authoritativeSource: 'BACKEND_API';
  total?: number;
  routingMode?: string;
  errorKind?: RideSearchErrorKind;
  errorMessage?: string;
}

export type PassengerBookingStatus =
  | 'REQUEST_SENT'
  | 'REQUEST_FAILED'
  | 'DRIVER_ACCEPTED'
  | 'DRIVER_ARRIVING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export type PaymentMethodOption =
  | 'RAZORPAY'
  | 'UPI'
  | 'WALLET'
  | 'CARD'
  | 'NET_BANKING';

export interface PassengerBooking {
  id: string;
  requestId: string;
  rideId: string;
  journeyId: string;
  backendStatus: BookingStatus;
  providerType?: JourneyProviderType;
  agencyId?: string | null;
  driverProfileId?: string;
  serviceName: string;
  driverName: string;
  driverRating: number | null;
  reviewCount: number;
  driverAvatar: string;
  vehicleImage: string;
  pickupId: string;
  pickupName: string;
  pickupArea: string;
  pickupCoordinates: Coordinates;
  destinationId: string;
  destinationName: string;
  destinationArea: string;
  dropoffCoordinates: Coordinates;
  dateLabel: string;
  departureTimeRangeLabel: string;
  departureTimeIso: string;
  durationMin: number;
  distanceKm: number;
  seatsBooked: number;
  status: PassengerBookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethodOption;
  transactionId?: string;
  latestPayment?: BookingDto['latestPayment'];
  latestRefund?: BookingDto['latestRefund'];
  cancellationRefundSummary?: BookingDto['cancellationRefundSummary'];
  requestedAtLabel: string;
  expiresAtIso: string;
  acceptedAtIso?: string | null;
  confirmedAtIso?: string | null;
  cancelledAtIso?: string | null;
  cancellationReason?: string | null;
  rejectionReason?: string | null;
  completedAtIso?: string | null;
  fareBreakdown: FareBreakdown;
  reviewSubmitted?: boolean;
  reviewRating?: number;
  reviewTags?: readonly string[];
  reviewComment?: string;
  hasLiveTracking?: boolean;
}

export interface PaymentVerificationResult {
  ok: boolean;
  status: PaymentStatus;
  payment?: PaymentTransactionDto;
  transactionId?: string;
  amountInr: number;
  verifiedAtIso?: string;
  errorCode?: string;
  errorMessage?: string;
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
  eventType: string;
  title: string;
  body: string;
  timestampLabel: string;
  read: boolean;
  tone: 'blue' | 'green' | 'red' | 'violet' | 'amber' | 'neutral';
  iconKey:
    | 'bus'
    | 'alert'
    | 'megaphone'
    | 'cancel'
    | 'card'
    | 'star'
    | 'settings';
  destinationHref: string;
}

export type RideHistoryFilterTab =
  | 'ALL'
  | 'COMPLETED'
  | 'PENDING'
  | 'CANCELLED';

export type RideHistoryPeriod =
  | 'THIS_WEEK'
  | 'LAST_WEEK'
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
  ratingSubmitted?: boolean;
  paymentStatus?: BackendPaymentStatus | PaymentStatus;
  refundStatus?: string | null;
}

export interface SavedLocationItem {
  id: string;
  label: string;
  stopName: string;
  area: string;
  tag: 'HOME' | 'COLLEGE' | 'FREQUENT';
  coordinates?: Coordinates;
}

export interface SosTimelineStepItem {
  id: string;
  label: string;
  subtitle?: string;
  timestampLabel: string;
  done: boolean;
  active?: boolean;
}

export interface PassengerSosSession {
  active: boolean;
  incidentId?: string;
  bookingId?: string | null;
  journeyId?: string | null;
  incidentType: SosIncidentType;
  backendStatus: SosIncidentStatus;
  escalationCount: number;
  startedAtIso: string;
  locationLabel: string;
  locationSource: 'BROWSER_GPS' | 'UNAVAILABLE';
  coordinates?: { latitude: number; longitude: number; accuracyMeters?: number } | null;
  externalPoliceDispatched: boolean;
  emergencyContactsCount: number;
  hasPassengerEmergencyContact: boolean;
  resolutionNotes?: string | null;
  steps: readonly SosTimelineStepItem[];
}

export interface ResolvedSosSummary {
  incidentId: string;
  triggeredAtLabel: string;
  durationLabel: string;
  locationLabel: string;
  status: SosIncidentStatus;
  resolutionNotes?: string | null;
  emergencyContactsCount: number;
}

export interface SupportTicketFormInput {
  category: SupportTicketCategory;
  priority?: SupportTicketPriority;
  subject: string;
  description: string;
  bookingId?: string;
  paymentTransactionId?: string;
}

export interface TrackingLiveViewState {
  trackingState: JourneyTrackingStateDto | null;
  history: LocationHistoryPointDto[];
  loading: boolean;
  error: string | null;
}

export type RealtimeConnectionStatus =
  | 'IDLE'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'ERROR'
  | 'DISCONNECTED';

export type {
  BookingDto,
  JourneyTrackingStateDto,
  NotificationPreferenceDto,
  PaymentTransactionDto,
  PushDeviceTokenDto,
  RatingDto,
  SosIncidentDto,
  SosIncidentType,
  SupportTicketCategory,
  SupportTicketDetailDto,
  SupportTicketDto,
  SupportTicketPriority,
};
