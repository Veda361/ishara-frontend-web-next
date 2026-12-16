import {
  IshaaraApiError,
  createIdempotencyKey,
} from '@ishaara/api-client';
import type {
  BookingDto,
  Coordinates,
  DevicePlatform,
  EmergencyContactPreferenceDto,
  JourneyTrackingStateDto,
  MatchedJourneyResultDto,
  MessageDto,
  NotificationPreferenceDto,
  NotificationPushConfigDto,
  NotificationRecordDto,
  PaymentTransactionDto,
  PublicJourneyRouteDto,
  PushDeviceTokenDto,
  RatingDto,
  RefundTransactionDto,
  SosIncidentDto,
  SosIncidentType,
  SupportTicketDetailDto,
  SupportTicketDto,
} from '@ishaara/shared-types';
import { webApiClient } from '@/lib/api-client';
import { CAMPUS_STOPS } from '../data/campusCatalog';
import type {
  AvailableRide,
  PassengerBooking,
  PassengerBookingStatus,
  PassengerNotification,
  PassengerNotificationGroup,
  PassengerSosSession,
  PaymentStatus,
  PaymentVerificationResult,
  ResolvedSosSummary,
  ReviewSubmissionInput,
  RideFilterChip,
  RideHistoryEntry,
  RideHistoryFilterTab,
  RideHistoryPeriod,
  RideSearchQuery,
  RideSearchResult,
  RideSortOption,
  RideStopSchedule,
  SupportTicketFormInput,
} from '../types';

export function formatCurrencyInr(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toFixed(decimals)}`;
}

export function minorToInr(minorUnits: number): number {
  return Math.round((minorUnits / 100) * 100) / 100;
}

const IMAGE_BY_VEHICLE: Record<string, string> = {
  HATCHBACK: '/images/passenger/shared-auto-thumb.png',
  SEDAN: '/images/passenger/shared-auto-thumb.png',
  SUV: '/images/passenger/shuttle-photo-real.png',
  MUV: '/images/passenger/shuttle-photo-real.png',
  MINIBUS: '/images/passenger/shuttle-photo-real.png',
  BUS: '/images/passenger/bus-at-stop.png',
};

const VEHICLE_LABELS: Record<string, string> = {
  HATCHBACK: 'Campus Cab',
  SEDAN: 'Shared Sedan',
  SUV: 'Campus SUV',
  MUV: 'Campus MUV',
  MINIBUS: 'Campus Shuttle',
  BUS: 'Campus Express Bus',
};

function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return 'Scheduled';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Scheduled';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateBadge(iso: string | null | undefined): string {
  if (!iso) return 'Upcoming';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Upcoming';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildDepartureIsoFromQuery(query: RideSearchQuery): string {
  if (query.departureIso) {
    const parsed = new Date(query.departureIso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  const base = new Date();
  if (query.dateLabel.toLowerCase().includes('tomorrow')) {
    base.setDate(base.getDate() + 1);
  }

  const label = query.timeSlotLabel.trim().toLowerCase();
  if (label === 'leaving now' || label === '') {
    const plusFive = new Date(base.getTime() + 5 * 60_000);
    return plusFive.toISOString();
  }

  const match = /^(\d{1,2}):(\d{2})\s*(am|pm)?$/i.exec(label);
  if (match) {
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
    base.setHours(hours, minutes, 0, 0);
    if (base.getTime() < Date.now() - 10 * 60_000) {
      base.setDate(base.getDate() + 1);
    }
    return base.toISOString();
  }

  return new Date(base.getTime() + 5 * 60_000).toISOString();
}

export function resolveStopCoordinates(
  stopId: string,
  fallbackLabel?: string,
): Coordinates {
  const byId = CAMPUS_STOPS.find((stop) => stop.id === stopId);
  if (byId) {
    return { latitude: byId.latitude, longitude: byId.longitude };
  }
  if (fallbackLabel) {
    const lower = fallbackLabel.trim().toLowerCase();
    const byName = CAMPUS_STOPS.find(
      (stop) =>
        stop.name.toLowerCase() === lower || stop.area.toLowerCase() === lower,
    );
    if (byName) {
      return { latitude: byName.latitude, longitude: byName.longitude };
    }
  }
  const defaultStop = CAMPUS_STOPS[0]!;
  return { latitude: defaultStop.latitude, longitude: defaultStop.longitude };
}

export function filterStops(searchText: string) {
  const term = searchText.trim().toLowerCase();
  if (!term) return [...CAMPUS_STOPS];
  return CAMPUS_STOPS.filter(
    (stop) =>
      stop.name.toLowerCase().includes(term) ||
      stop.area.toLowerCase().includes(term) ||
      stop.category.toLowerCase().includes(term),
  );
}

export function validateSearchQuery(query: RideSearchQuery): string | null {
  if (!query.pickupId || !query.pickupName.trim()) {
    return 'Please select a pickup stop.';
  }
  if (!query.destinationId || !query.destinationName.trim()) {
    return 'Please select a destination stop.';
  }
  if (query.pickupId === query.destinationId) {
    return 'Pickup and destination cannot be the same stop.';
  }
  if (query.passengersCount < 1 || query.passengersCount > 8) {
    return 'Passengers count must be between 1 and 8.';
  }
  return null;
}

export function mapMatchedJourneyToAvailableRide(
  item: MatchedJourneyResultDto,
): AvailableRide {
  const vehicleImg =
    IMAGE_BY_VEHICLE[item.vehicle.category] ??
    '/images/passenger/shuttle-photo-real.png';
  const durationMin = Math.max(1, Math.round(item.route.durationSeconds / 60));
  const totalDistanceKm = Math.round((item.route.distanceMeters / 1000) * 10) / 10;
  const departureMs = new Date(item.schedule.departureTime).getTime();
  const minutesAway = Number.isNaN(departureMs)
    ? 5
    : Math.max(1, Math.round((departureMs - Date.now()) / 60_000));

  const stops: RideStopSchedule[] = [
    {
      stopId: `${item.journeyId}-origin`,
      stopName: item.route.originLabel,
      locationLabel: 'Journey Origin',
      arrivalTimeLabel: formatTimeShort(item.schedule.departureTime),
      offsetLabel: 'Board here',
      isCurrentStop: true,
      boardingRole: 'BOARD_HERE',
    },
    {
      stopId: `${item.journeyId}-dest`,
      stopName: item.route.destinationLabel,
      locationLabel: 'Destination',
      arrivalTimeLabel: formatTimeShort(item.schedule.estimatedArrivalTime),
      offsetLabel: `${durationMin} min`,
      boardingRole: 'DROP_HERE',
    },
  ];

  const baseFareInr = minorToInr(item.fare.perSeatMinor);
  const serviceName =
    item.providerType === 'AGENCY' && item.agencyDisplayName
      ? `${item.agencyDisplayName} · ${item.vehicle.manufacturer} ${item.vehicle.model}`
      : `${VEHICLE_LABELS[item.vehicle.category] ?? item.vehicle.category} · ${item.vehicle.manufacturer} ${item.vehicle.model}`;

  const corridorKm =
    Math.round((item.matching.pickupCorridorDistanceMeters / 1000) * 10) / 10;

  return {
    id: item.journeyId,
    providerType: item.providerType,
    agencyDisplayName: item.agencyDisplayName,
    serviceName,
    vehicleCategory: item.vehicle.category,
    vehicleLabel: `${item.vehicle.manufacturer} ${item.vehicle.model}`,
    vehicleImage: vehicleImg,
    galleryImages: [vehicleImg, '/images/passenger/bus-at-stop.png'],
    driverName: item.driverDisplayName,
    driverAvatar: '/images/mock-driver-avatar.png',
    driverRating: null,
    reviewCount: 0,
    status: item.seats.availableSeats <= 0 ? 'FULL' : minutesAway <= 15 ? 'STARTING_SOON' : 'ACTIVE',
    fareInr: baseFareInr,
    convenienceFeeInr: 0,
    farePerSeatMinor: item.fare.perSeatMinor,
    currency: item.fare.currency,
    departureTimeIso: item.schedule.departureTime,
    estimatedArrivalIso: item.schedule.estimatedArrivalTime,
    arrivalMinutes: minutesAway,
    arrivalLabel: minutesAway < 60 ? `${minutesAway} min` : formatTimeShort(item.schedule.departureTime),
    distanceAwayKm: corridorKm,
    distanceAwayLabel:
      item.matching.pickupCorridorDistanceMeters < 1000
        ? `${Math.round(item.matching.pickupCorridorDistanceMeters)} m corridor offset`
        : `${corridorKm} km corridor offset`,
    routeSummaryLabel: `${item.route.originLabel} → ${item.route.destinationLabel}`,
    originLabel: item.route.originLabel,
    destinationLabel: item.route.destinationLabel,
    estimatedDurationMin: durationMin,
    totalDistanceKm,
    availableSeats: item.seats.availableSeats,
    totalSeats: item.seats.publishedSeats,
    routeProgressRatio: 0,
    hasLiveTracking: true,
    compatibilityTier: item.matching.compatibilityTier,
    additionalDistanceMeters: item.matching.estimatedAdditionalDistanceMeters,
    additionalDurationSeconds: item.matching.estimatedAdditionalDurationSeconds,
    routingProviderName: item.route.routingProviderName,
    routeGeometry: item.route.geometry,
    trustIndicators: {
      safeVerifiedBy:
        item.providerType === 'AGENCY' && item.agencyDisplayName
          ? `Agency: ${item.agencyDisplayName}`
          : 'Verified Individual Driver',
      studentsPreferred: item.matching.compatibilityTier === 'EXACT_ROUTE_MATCH',
      punctualityLabel:
        item.matching.compatibilityTier === 'EXACT_ROUTE_MATCH'
          ? 'Exact Route Match'
          : 'Compatible Detour',
    },
    stops,
  };
}

export function mapPublicRouteToAvailableRide(
  route: PublicJourneyRouteDto,
): AvailableRide {
  const vehicleImg =
    IMAGE_BY_VEHICLE[route.vehicle.category] ??
    '/images/passenger/shuttle-photo-real.png';
  const durationMin = route.routeDurationSeconds
    ? Math.max(1, Math.round(route.routeDurationSeconds / 60))
    : 20;
  const totalDistanceKm = route.routeDistanceMeters
    ? Math.round((route.routeDistanceMeters / 1000) * 10) / 10
    : 4;
  const departureMs = new Date(route.departureTime).getTime();
  const minutesAway = Number.isNaN(departureMs)
    ? 5
    : Math.max(1, Math.round((departureMs - Date.now()) / 60_000));

  return {
    id: route.journeyId,
    providerType: route.providerType,
    agencyDisplayName: null,
    serviceName: `${VEHICLE_LABELS[route.vehicle.category] ?? route.vehicle.category} · ${route.vehicle.manufacturer} ${route.vehicle.model}`,
    vehicleCategory: route.vehicle.category,
    vehicleLabel: `${route.vehicle.manufacturer} ${route.vehicle.model}`,
    vehicleImage: vehicleImg,
    galleryImages: [vehicleImg],
    driverName:
      route.providerType === 'AGENCY' ? 'Agency Assigned Driver' : 'Verified Driver',
    driverAvatar: '/images/mock-driver-avatar.png',
    driverRating: null,
    reviewCount: 0,
    status: route.availableSeats <= 0 || route.status === 'FULL' ? 'FULL' : 'ACTIVE',
    fareInr: minorToInr(route.farePerSeatMinor),
    convenienceFeeInr: 0,
    farePerSeatMinor: route.farePerSeatMinor,
    currency: route.currency,
    departureTimeIso: route.departureTime,
    estimatedArrivalIso: route.estimatedArrivalTime,
    arrivalMinutes: minutesAway,
    arrivalLabel: formatTimeShort(route.departureTime),
    distanceAwayKm: 0,
    distanceAwayLabel: 'Corridor Verified',
    routeSummaryLabel: `${route.originLabel} → ${route.destinationLabel}`,
    originLabel: route.originLabel,
    destinationLabel: route.destinationLabel,
    estimatedDurationMin: durationMin,
    totalDistanceKm,
    availableSeats: route.availableSeats,
    totalSeats: route.publishedSeats,
    routeProgressRatio: 0,
    hasLiveTracking: route.status === 'IN_PROGRESS' || route.status === 'PUBLISHED',
    routingProviderName: route.routingProviderName,
    routeGeometry: route.routeGeoJson,
    trustIndicators: {
      safeVerifiedBy:
        route.providerType === 'AGENCY'
          ? 'Authorized Agency Fleet'
          : 'Platform Verified Driver',
      studentsPreferred: true,
      punctualityLabel: `Status: ${route.status}`,
    },
    stops: [
      {
        stopId: `${route.journeyId}-origin`,
        stopName: route.originLabel,
        locationLabel: 'Origin',
        arrivalTimeLabel: formatTimeShort(route.departureTime),
        offsetLabel: 'Departure',
        isCurrentStop: true,
        boardingRole: 'BOARD_HERE',
      },
      {
        stopId: `${route.journeyId}-dest`,
        stopName: route.destinationLabel,
        locationLabel: 'Destination',
        arrivalTimeLabel: formatTimeShort(route.estimatedArrivalTime),
        offsetLabel: `${durationMin} min`,
        boardingRole: 'DROP_HERE',
      },
    ],
  };
}

export function mapBookingStatusToUiStatus(
  booking: BookingDto,
): PassengerBookingStatus {
  if (booking.status === 'CANCELLED' || booking.status === 'EXPIRED') {
    return 'CANCELLED';
  }
  if (booking.status === 'REJECTED') {
    return 'REQUEST_FAILED';
  }
  if (booking.status === 'COMPLETED') {
    return 'COMPLETED';
  }
  if (booking.journey?.status === 'IN_PROGRESS' && booking.status === 'CONFIRMED') {
    return 'IN_PROGRESS';
  }
  if (booking.status === 'CONFIRMED') {
    return 'DRIVER_ARRIVING';
  }
  if (booking.status === 'ACCEPTED') {
    return 'DRIVER_ACCEPTED';
  }
  return 'REQUEST_SENT';
}

export function mapPaymentStatusToUiStatus(booking: BookingDto): PaymentStatus {
  if (booking.latestPayment?.status === 'CAPTURED' || booking.confirmedAt) {
    return 'PAID';
  }
  if (booking.latestPayment?.status === 'FAILED') {
    return 'FAILED';
  }
  if (
    booking.latestPayment?.status === 'CREATED' ||
    booking.latestPayment?.status === 'PENDING' ||
    booking.latestPayment?.status === 'AUTHORIZED'
  ) {
    return 'PENDING';
  }
  return 'UNPAID';
}

export function mapBookingDtoToPassengerBooking(
  dto: BookingDto,
  rideContext?: AvailableRide | null,
): PassengerBooking {
  const departureIso = dto.journey?.departureTime ?? dto.createdAt;
  const durationMin = rideContext?.estimatedDurationMin ?? 25;
  const departureDate = new Date(departureIso);
  const approxEndIso = Number.isNaN(departureDate.getTime())
    ? null
    : new Date(departureDate.getTime() + durationMin * 60_000).toISOString();

  return {
    id: dto.id,
    requestId: dto.id,
    rideId: dto.journeyId,
    journeyId: dto.journeyId,
    backendStatus: dto.status,
    providerType:
      rideContext?.providerType ?? (dto.agencyId ? 'AGENCY' : 'INDIVIDUAL'),
    agencyId: dto.agencyId,
    driverProfileId: dto.journey?.driverProfileId,
    serviceName:
      rideContext?.serviceName ??
      (dto.agencyId ? 'Agency Shuttle Ride' : 'Individual Shared Ride'),
    driverName:
      rideContext?.driverName ??
      (dto.agencyId ? 'Assigned Agency Driver' : 'Verified Driver'),
    driverRating: rideContext?.driverRating ?? null,
    reviewCount: rideContext?.reviewCount ?? 0,
    driverAvatar: rideContext?.driverAvatar ?? '/images/mock-driver-avatar.png',
    vehicleImage:
      rideContext?.vehicleImage ?? '/images/passenger/shuttle-photo-real.png',
    pickupId: dto.pickupLabel,
    pickupName: dto.pickupLabel,
    pickupArea: dto.journey?.originLabel ?? dto.pickupLabel,
    pickupCoordinates: {
      latitude: dto.pickupLatitude,
      longitude: dto.pickupLongitude,
    },
    destinationId: dto.dropoffLabel,
    destinationName: dto.dropoffLabel,
    destinationArea: dto.journey?.destinationLabel ?? dto.dropoffLabel,
    dropoffCoordinates: {
      latitude: dto.dropoffLatitude,
      longitude: dto.dropoffLongitude,
    },
    dateLabel: formatDateBadge(departureIso),
    departureTimeRangeLabel: `${formatTimeShort(departureIso)} – ${formatTimeShort(approxEndIso)}`,
    departureTimeIso: departureIso,
    durationMin,
    distanceKm: rideContext?.totalDistanceKm ?? 4.5,
    seatsBooked: dto.seatsRequested,
    status: mapBookingStatusToUiStatus(dto),
    paymentStatus: mapPaymentStatusToUiStatus(dto),
    transactionId: dto.latestPayment?.providerOrderId ?? dto.latestPayment?.id,
    latestPayment: dto.latestPayment ?? null,
    latestRefund: dto.latestRefund ?? null,
    cancellationRefundSummary: dto.cancellationRefundSummary,
    requestedAtLabel: formatTimeShort(dto.createdAt),
    expiresAtIso: dto.expiresAt,
    acceptedAtIso: dto.acceptedAt,
    confirmedAtIso: dto.confirmedAt,
    cancelledAtIso: dto.cancelledAt,
    cancellationReason: dto.cancellationReason,
    rejectionReason: dto.rejectionReason,
    completedAtIso: dto.completedAt,
    fareBreakdown: {
      baseFareInr: minorToInr(dto.subtotalMinor),
      convenienceFeeInr: minorToInr(dto.platformFeeMinor),
      seatsCount: dto.seatsRequested,
      totalInr: minorToInr(dto.totalAmountMinor),
      currency: dto.currency,
    },
    hasLiveTracking:
      dto.status === 'CONFIRMED' || dto.journey?.status === 'IN_PROGRESS',
  };
}

export function mapBookingToHistoryEntry(
  booking: PassengerBooking,
): RideHistoryEntry {
  const created = new Date(booking.departureTimeIso || Date.now());
  const now = new Date();
  const ageDays = Math.floor(
    (now.getTime() - created.getTime()) / (24 * 60 * 60 * 1000),
  );

  let period: RideHistoryPeriod = 'THIS_WEEK';
  let periodHeading = 'Recent';
  if (ageDays > 30) {
    period = 'OLDER_MONTHS';
    periodHeading = created.toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
  } else if (ageDays > 14) {
    period = 'LAST_MONTH';
    periodHeading = 'Last Month';
  } else if (ageDays > 7) {
    period = 'LAST_WEEK';
    periodHeading = 'Last Week';
  } else {
    period = 'THIS_WEEK';
    periodHeading = 'This Week';
  }

  const [dep = 'Scheduled', arr = 'Scheduled'] = booking.departureTimeRangeLabel
    .split('–')
    .map((s) => s.trim());

  const status: Exclude<RideHistoryFilterTab, 'ALL'> =
    booking.backendStatus === 'COMPLETED'
      ? 'COMPLETED'
      : booking.backendStatus === 'CANCELLED' ||
          booking.backendStatus === 'REJECTED' ||
          booking.backendStatus === 'EXPIRED'
        ? 'CANCELLED'
        : 'PENDING';

  return {
    id: `hist-${booking.id}`,
    rideId: booking.rideId,
    bookingId: booking.id,
    dayNumber: Number.isNaN(created.getTime())
      ? '--'
      : String(created.getDate()).padStart(2, '0'),
    monthLabel: Number.isNaN(created.getTime())
      ? ''
      : created.toLocaleDateString('en-IN', { month: 'short' }),
    period,
    periodHeading,
    sourceName: booking.pickupName,
    destinationName: booking.destinationName,
    departureTimeLabel: dep,
    arrivalTimeLabel: arr,
    durationMin: booking.durationMin,
    vehicleImage: booking.vehicleImage,
    vehicleRegistration: booking.providerType === 'AGENCY' ? 'Agency Fleet' : 'Individual Vehicle',
    fareInr: booking.fareBreakdown.totalInr,
    status,
    destinationHref:
      booking.backendStatus === 'COMPLETED'
        ? `/passenger/bookings/${booking.id}/review`
        : booking.paymentStatus === 'PAID'
          ? `/passenger/bookings/${booking.id}/success`
          : `/passenger/requests/${booking.id}`,
    ratingSubmitted: booking.reviewSubmitted,
    paymentStatus: booking.latestPayment?.status ?? booking.paymentStatus,
    refundStatus: booking.latestRefund?.status ?? null,
  };
}

export function resolveSafePassengerRoute(metadata: Record<string, unknown> | null): string {
  const bookingId =
    typeof metadata?.['bookingId'] === 'string' ? metadata['bookingId'] : null;
  const incidentId =
    typeof metadata?.['incidentId'] === 'string' ? metadata['incidentId'] : null;
  const explicit =
    typeof metadata?.['deepLink'] === 'string' ? metadata['deepLink'] : null;

  if (
    explicit &&
    explicit.startsWith('/passenger/') &&
    !explicit.startsWith('//') &&
    !/[:\r\n]/.test(explicit)
  ) {
    return explicit;
  }

  if (incidentId) {
    return '/passenger/sos';
  }
  if (bookingId) {
    return `/passenger/requests/${encodeURIComponent(bookingId)}`;
  }
  return '/passenger/my-rides';
}

export function mapNotificationRecordToPassengerNotification(
  record: NotificationRecordDto,
): PassengerNotification {
  const created = new Date(record.createdAt);
  const ageHours = Math.max(0, (Date.now() - created.getTime()) / 3_600_000);
  const group: PassengerNotificationGroup =
    ageHours <= 24 ? 'TODAY' : ageHours <= 72 ? 'EARLIER' : 'THIS_MONTH';

  const ev = record.eventType.toUpperCase();
  const category: PassengerNotification['category'] =
    ev.includes('BOOKING') || ev.includes('JOURNEY') || ev.includes('TRACKING')
      ? 'RIDE_UPDATES'
      : ev.includes('SUPPORT') || ev.includes('RATING') || ev.includes('SOS')
        ? 'ACCOUNT'
        : 'SYSTEM';

  const tone: PassengerNotification['tone'] = ev.includes('SOS')
    ? 'red'
    : ev.includes('CONFIRMED') || ev.includes('COMPLETED') || ev.includes('ACCEPTED')
      ? 'green'
      : ev.includes('PAYMENT')
        ? 'blue'
        : ev.includes('CANCEL') || ev.includes('FAILED')
          ? 'amber'
          : 'violet';

  const iconKey: PassengerNotification['iconKey'] = ev.includes('SOS')
    ? 'alert'
    : ev.includes('PAYMENT') || ev.includes('REFUND')
      ? 'card'
      : ev.includes('RATING')
        ? 'star'
        : ev.includes('CANCEL')
          ? 'cancel'
          : 'bus';

  return {
    id: record.id,
    category,
    group,
    eventType: record.eventType,
    title: record.title,
    body: record.body,
    timestampLabel: Number.isNaN(created.getTime())
      ? ''
      : `${formatDateBadge(record.createdAt)} · ${formatTimeShort(record.createdAt)}`,
    read: Boolean(record.readAt),
    tone,
    iconKey,
    destinationHref: resolveSafePassengerRoute(record.metadata),
  };
}

export function mapSosIncidentToSession(
  incident: SosIncidentDto,
  locationLabel?: string,
): PassengerSosSession {
  const terminal =
    incident.status === 'RESOLVED' ||
    incident.status === 'CLOSED' ||
    incident.status === 'FALSE_ALARM';

  const contactsMeta = (incident.emergencyContactsNotified ?? {}) as Record<
    string,
    unknown
  >;

  const steps =
    incident.history && incident.history.length > 0
      ? incident.history.map((h, idx, arr) => ({
          id: h.id,
          label: `Status: ${h.toStatus}`,
          subtitle: h.notes ?? undefined,
          timestampLabel: formatTimeShort(h.createdAt),
          done: true,
          active: !terminal && idx === arr.length - 1,
        }))
      : [
          {
            id: `${incident.id}-open`,
            label: 'SOS Incident Recorded',
            subtitle: 'Safety record stored with timestamped context.',
            timestampLabel: formatTimeShort(incident.createdAt),
            done: true,
            active: !terminal,
          },
        ];

  return {
    active: !terminal,
    incidentId: incident.id,
    bookingId: incident.bookingId,
    journeyId: incident.journeyId,
    incidentType: incident.incidentType,
    backendStatus: incident.status,
    escalationCount: incident.escalationCount,
    startedAtIso: incident.createdAt,
    locationLabel:
      locationLabel ??
      (incident.latitude !== null && incident.longitude !== null
        ? `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`
        : 'GPS coordinates unavailable'),
    locationSource:
      incident.latitude !== null && incident.longitude !== null
        ? 'BROWSER_GPS'
        : 'UNAVAILABLE',
    coordinates:
      incident.latitude !== null && incident.longitude !== null
        ? {
            latitude: incident.latitude,
            longitude: incident.longitude,
            ...(incident.accuracyMeters !== null
              ? { accuracyMeters: incident.accuracyMeters }
              : {}),
          }
        : null,
    externalPoliceDispatched: Boolean(contactsMeta['externalPoliceDispatched']),
    emergencyContactsCount:
      typeof contactsMeta['preferenceContactsCount'] === 'number'
        ? (contactsMeta['preferenceContactsCount'] as number)
        : 0,
    hasPassengerEmergencyContact: Boolean(
      contactsMeta['hasPassengerEmergencyContact'],
    ),
    resolutionNotes: incident.resolutionNotes,
    steps,
  };
}

export function mapSosIncidentToResolvedSummary(
  incident: SosIncidentDto,
  locationLabel?: string,
): ResolvedSosSummary {
  const startMs = new Date(incident.createdAt).getTime();
  const endMs = new Date(
    incident.resolvedAt ?? incident.closedAt ?? incident.updatedAt,
  ).getTime();
  const durationSecs =
    Number.isFinite(startMs) && Number.isFinite(endMs)
      ? Math.max(0, Math.round((endMs - startMs) / 1000))
      : 0;
  const mins = Math.floor(durationSecs / 60);
  const secs = durationSecs % 60;
  const contactsMeta = (incident.emergencyContactsNotified ?? {}) as Record<
    string,
    unknown
  >;

  return {
    incidentId: incident.id,
    triggeredAtLabel: `${formatDateBadge(incident.createdAt)}, ${formatTimeShort(incident.createdAt)}`,
    durationLabel: `${mins} min ${secs} sec`,
    locationLabel:
      locationLabel ??
      (incident.latitude !== null && incident.longitude !== null
        ? `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`
        : 'No GPS coordinates attached'),
    status: incident.status,
    resolutionNotes: incident.resolutionNotes,
    emergencyContactsCount:
      typeof contactsMeta['preferenceContactsCount'] === 'number'
        ? (contactsMeta['preferenceContactsCount'] as number)
        : 0,
  };
}

export function filterAndSortRides(
  rides: readonly AvailableRide[],
  filterChip: RideFilterChip,
  sortBy: RideSortOption,
): AvailableRide[] {
  let list = [...rides];

  if (filterChip === 'PRICE') {
    list = list.filter((r) => r.fareInr <= 50);
  } else if (filterChip === 'TIME') {
    list = list.filter((r) => r.arrivalMinutes <= 45);
  } else if (filterChip === 'NEARBY') {
    list = list.filter((r) => r.distanceAwayKm <= 2.0);
  } else if (filterChip === 'INDIVIDUAL') {
    list = list.filter((r) => r.providerType === 'INDIVIDUAL');
  } else if (filterChip === 'AGENCY') {
    list = list.filter((r) => r.providerType === 'AGENCY');
  }

  list.sort((a, b) => {
    if (sortBy === 'LOWEST_FARE') {
      return a.farePerSeatMinor - b.farePerSeatMinor;
    }
    if (sortBy === 'HIGHEST_RATED') {
      return (b.driverRating ?? 0) - (a.driverRating ?? 0);
    }
    if (sortBy === 'EARLIEST') {
      return a.arrivalMinutes - b.arrivalMinutes;
    }
    return a.distanceAwayKm - b.distanceAwayKm;
  });

  return list;
}

export function normalizeApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof IshaaraApiError) {
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

let razorpayScriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser window.'));
  }

  const w = window as unknown as { Razorpay?: unknown };
  if (typeof w.Razorpay === 'function') {
    return Promise.resolve();
  }

  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          razorpayScriptPromise = null;
          reject(new Error('Unable to load Razorpay Checkout script.'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Unable to load Razorpay Checkout script. Check your network connection.'));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export interface RazorpayCheckoutHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export const passengerService = {
  async searchAvailableRides(
    query: RideSearchQuery,
    options?: { signal?: AbortSignal },
  ): Promise<RideSearchResult> {
    try {
      const departureTime = buildDepartureIsoFromQuery(query);
      const res = await webApiClient.journeys.search(
        {
          pickup: query.pickupCoordinates,
          destination: query.destinationCoordinates,
          departureTime,
          departureWindowMinutes: 180,
          passengerCount: query.passengersCount,
          maxPickupDetourMeters: 5000,
          maxDestinationDetourMeters: 5000,
          ...(query.vehicleCategories?.length
            ? { vehicleCategories: query.vehicleCategories }
            : {}),
          ...(query.maxFarePerSeatMinor !== undefined
            ? { maxFarePerSeatMinor: query.maxFarePerSeatMinor }
            : {}),
          page: 1,
          limit: 20,
        },
        options?.signal,
      );

      const rides = res.items.map(mapMatchedJourneyToAvailableRide);
      return {
        ok: true,
        rides,
        total: res.pagination.total,
        authoritativeSource: 'BACKEND_API',
        ...(rides.length === 0 ? { errorKind: 'NO_RESULTS' as const } : {}),
      };
    } catch (err) {
      if (err instanceof IshaaraApiError) {
        if (err.code === 'ROUTING_UNAVAILABLE' || err.status === 503) {
          return {
            ok: false,
            rides: [],
            authoritativeSource: 'BACKEND_API',
            errorKind: 'ROUTING_UNAVAILABLE',
            errorMessage: err.message,
          };
        }
        return {
          ok: false,
          rides: [],
          authoritativeSource: 'BACKEND_API',
          errorKind: err.status === 0 ? 'NETWORK_ERROR' : 'SERVER_ERROR',
          errorMessage: err.message,
        };
      }
      return {
        ok: false,
        rides: [],
        authoritativeSource: 'BACKEND_API',
        errorKind: 'NETWORK_ERROR',
        errorMessage: 'Unable to reach ISHAARA search service.',
      };
    }
  },

  async getJourneyRoute(
    journeyId: string,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; ride?: AvailableRide; errorMessage?: string }> {
    try {
      const route = await webApiClient.journeys.getRoute(journeyId, signal);
      return {
        ok: true,
        ride: mapPublicRouteToAvailableRide(route),
      };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to load journey route.'),
      };
    }
  },

  async createBooking(params: {
    ride: AvailableRide;
    searchQuery: RideSearchQuery;
    idempotencyKey?: string;
  }): Promise<{
    ok: boolean;
    booking?: PassengerBooking;
    errorCode?: string;
    errorMessage?: string;
  }> {
    try {
      const dto = await webApiClient.bookings.create({
        journeyId: params.ride.id,
        seatsRequested: params.searchQuery.passengersCount,
        pickupLabel: params.searchQuery.pickupName,
        pickupCoordinates: params.searchQuery.pickupCoordinates,
        dropoffLabel: params.searchQuery.destinationName,
        dropoffCoordinates: params.searchQuery.destinationCoordinates,
        idempotencyKey: params.idempotencyKey ?? createIdempotencyKey('bk'),
      });
      return {
        ok: true,
        booking: mapBookingDtoToPassengerBooking(dto, params.ride),
      };
    } catch (err) {
      return {
        ok: false,
        errorCode: err instanceof IshaaraApiError ? err.code : 'BOOKING_ERROR',
        errorMessage: normalizeApiErrorMessage(err, 'Unable to create booking request.'),
      };
    }
  },

  async listMyBookings(signal?: AbortSignal): Promise<{
    ok: boolean;
    bookings: PassengerBooking[];
    errorMessage?: string;
  }> {
    try {
      const res = await webApiClient.bookings.listMine({ page: 1, limit: 50 }, signal);
      return {
        ok: true,
        bookings: res.items.map((item) => mapBookingDtoToPassengerBooking(item)),
      };
    } catch (err) {
      return {
        ok: false,
        bookings: [],
        errorMessage: normalizeApiErrorMessage(err, 'Unable to load bookings.'),
      };
    }
  },

  async getBookingById(
    bookingId: string,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; booking?: PassengerBooking; errorMessage?: string }> {
    try {
      const dto = await webApiClient.bookings.getById(bookingId, signal);
      return {
        ok: true,
        booking: mapBookingDtoToPassengerBooking(dto),
      };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Booking not found.'),
      };
    }
  },

  async cancelBooking(
    bookingId: string,
    reason: string,
  ): Promise<{ ok: boolean; booking?: PassengerBooking; errorMessage?: string }> {
    try {
      const dto = await webApiClient.bookings.cancel(
        bookingId,
        reason.trim() || 'Cancelled by passenger',
      );
      return {
        ok: true,
        booking: mapBookingDtoToPassengerBooking(dto),
      };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to cancel booking.'),
      };
    }
  },

  async createPaymentOrder(
    bookingId: string,
    idempotencyKey?: string,
  ): Promise<{
    ok: boolean;
    order?: PaymentTransactionDto;
    errorMessage?: string;
  }> {
    try {
      const order = await webApiClient.payments.createOrder(bookingId, idempotencyKey);
      return { ok: true, order };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to create payment order.'),
      };
    }
  },

  async verifyRazorpayPayment(input: {
    paymentId: string;
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }): Promise<PaymentVerificationResult> {
    try {
      const payment = await webApiClient.payments.verify(input);
      const isPaid = payment.status === 'CAPTURED';
      return {
        ok: isPaid,
        status: isPaid
          ? 'PAID'
          : payment.status === 'FAILED'
            ? 'FAILED'
            : 'PENDING',
        payment,
        transactionId: payment.providerPaymentId ?? payment.providerOrderId,
        amountInr: minorToInr(payment.amountMinorUnits),
        verifiedAtIso: payment.capturedAt ?? payment.updatedAt,
      };
    } catch (err) {
      return {
        ok: false,
        status: 'FAILED',
        amountInr: 0,
        errorCode: err instanceof IshaaraApiError ? err.code : 'VERIFY_FAILED',
        errorMessage: normalizeApiErrorMessage(err, 'Payment signature verification failed.'),
      };
    }
  },

  async getPaymentById(
    paymentId: string,
    signal?: AbortSignal,
  ): Promise<PaymentTransactionDto | null> {
    try {
      return await webApiClient.payments.getById(paymentId, signal);
    } catch {
      return null;
    }
  },

  async listMyPayments(
    page = 1,
    limit = 20,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; items: PaymentTransactionDto[]; errorMessage?: string }> {
    try {
      const res = await webApiClient.payments.listMine({ page, limit }, signal);
      return { ok: true, items: res.items };
    } catch (err) {
      return {
        ok: false,
        items: [],
        errorMessage: normalizeApiErrorMessage(err, 'Unable to fetch payment history.'),
      };
    }
  },

  async requestRefund(
    bookingId: string,
    reason: string,
  ): Promise<{ ok: boolean; refund?: RefundTransactionDto; errorMessage?: string }> {
    try {
      const refund = await webApiClient.payments.requestRefund(bookingId, reason);
      return { ok: true, refund };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to process refund request.'),
      };
    }
  },

  async getJourneyTracking(
    journeyId: string,
    signal?: AbortSignal,
  ): Promise<JourneyTrackingStateDto | null> {
    try {
      return await webApiClient.tracking.getJourney(journeyId, signal);
    } catch {
      return null;
    }
  },

  async createOrGetConversation(bookingId: string) {
    return webApiClient.conversations.create(bookingId);
  },

  async listConversationMessages(
    conversationId: string,
    page = 1,
    limit = 30,
    signal?: AbortSignal,
  ): Promise<{ items: MessageDto[]; total: number; totalPages: number }> {
    const res = await webApiClient.conversations.listMessages(
      conversationId,
      { page, limit },
      signal,
    );
    return {
      items: res.items,
      total: res.pagination.total,
      totalPages: res.pagination.totalPages,
    };
  },

  async sendConversationMessage(conversationId: string, body: string) {
    return webApiClient.conversations.sendMessage(conversationId, body);
  },

  async markConversationRead(conversationId: string) {
    return webApiClient.conversations.markRead(conversationId);
  },

  async reportConversation(conversationId: string, reason: string) {
    return webApiClient.conversations.report(conversationId, reason);
  },

  async triggerSos(input: {
    bookingId?: string;
    journeyId?: string;
    incidentType?: SosIncidentType;
    coordinates?: Coordinates & { accuracyMeters?: number };
    description?: string;
  }): Promise<{ ok: boolean; incident?: SosIncidentDto; errorMessage?: string }> {
    try {
      const incident = await webApiClient.sos.trigger({
        bookingId: input.bookingId,
        journeyId: input.journeyId,
        incidentType: input.incidentType ?? 'SECURITY_THREAT',
        coordinates: input.coordinates,
        description: input.description,
      });
      return { ok: true, incident };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to trigger SOS alert.'),
      };
    }
  },

  async listMySos(signal?: AbortSignal): Promise<SosIncidentDto[]> {
    try {
      return await webApiClient.sos.listMine(signal);
    } catch {
      return [];
    }
  },

  async getSosById(incidentId: string, signal?: AbortSignal): Promise<SosIncidentDto | null> {
    try {
      return await webApiClient.sos.getById(incidentId, signal);
    } catch {
      return null;
    }
  },

  async escalateSos(
    incidentId: string,
    notes?: string,
  ): Promise<{ ok: boolean; incident?: SosIncidentDto; errorMessage?: string }> {
    try {
      const incident = await webApiClient.sos.escalate(incidentId, notes);
      return { ok: true, incident };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to escalate SOS incident.'),
      };
    }
  },

  async getBookingRatings(
    bookingId: string,
    signal?: AbortSignal,
  ): Promise<RatingDto[]> {
    try {
      return await webApiClient.ratings.getBookingRatings(bookingId, signal);
    } catch {
      return [];
    }
  },

  validateReviewInput(input: ReviewSubmissionInput): string | null {
    if (input.rating < 1 || input.rating > 5) {
      return 'Please select a star rating between 1 and 5.';
    }
    if (input.comment.trim().length > 450) {
      return 'Review comment must be under 450 characters.';
    }
    return null;
  },

  async submitRating(
    input: ReviewSubmissionInput,
  ): Promise<{ ok: boolean; rating?: RatingDto; errorMessage?: string }> {
    const errMsg = this.validateReviewInput(input);
    if (errMsg) return { ok: false, errorMessage: errMsg };

    const tagsPrefix = input.tags.length > 0 ? `[${input.tags.join(', ')}] ` : '';
    const combinedReview = `${tagsPrefix}${input.comment.trim()}`.trim();

    try {
      const rating = await webApiClient.ratings.create({
        bookingId: input.bookingId,
        score: input.rating,
        ...(combinedReview ? { reviewText: combinedReview } : {}),
      });
      return { ok: true, rating };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to submit rating.'),
      };
    }
  },

  async createSupportTicket(
    input: SupportTicketFormInput,
  ): Promise<{ ok: boolean; ticket?: SupportTicketDto; errorMessage?: string }> {
    try {
      const ticket = await webApiClient.support.createTicket(input);
      return { ok: true, ticket };
    } catch (err) {
      return {
        ok: false,
        errorMessage: normalizeApiErrorMessage(err, 'Unable to submit support ticket.'),
      };
    }
  },

  async listMySupportTickets(
    page = 1,
    limit = 20,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; items: SupportTicketDto[]; errorMessage?: string }> {
    try {
      const res = await webApiClient.support.listMyTickets({ page, limit }, signal);
      return { ok: true, items: res.items };
    } catch (err) {
      return {
        ok: false,
        items: [],
        errorMessage: normalizeApiErrorMessage(err, 'Unable to load support tickets.'),
      };
    }
  },

  async getSupportTicket(
    ticketId: string,
    signal?: AbortSignal,
  ): Promise<SupportTicketDetailDto | null> {
    try {
      return await webApiClient.support.getTicket(ticketId, signal);
    } catch {
      return null;
    }
  },

  async addSupportTicketMessage(ticketId: string, body: string) {
    return webApiClient.support.addMessage(ticketId, body);
  },

  async listNotifications(
    page = 1,
    limit = 30,
    signal?: AbortSignal,
  ): Promise<PassengerNotification[]> {
    try {
      const res = await webApiClient.notifications.list({ page, limit }, signal);
      return res.items.map(mapNotificationRecordToPassengerNotification);
    } catch {
      return [];
    }
  },

  async markNotificationRead(notificationId: string) {
    return webApiClient.notifications.markRead(notificationId);
  },

  async getNotificationPreferences(
    signal?: AbortSignal,
  ): Promise<NotificationPreferenceDto | null> {
    try {
      return await webApiClient.notifications.getPreferences(signal);
    } catch {
      return null;
    }
  },

  async updateNotificationPreferences(input: {
    journeyUpdates?: boolean;
    messagesEnabled?: boolean;
    supportUpdates?: boolean;
    ratingReminders?: boolean;
    marketingEnabled?: boolean;
    emailEnabled?: boolean;
    smsEnabled?: boolean;
    pushEnabled?: boolean;
    emergencyContacts?: EmergencyContactPreferenceDto[];
  }) {
    return webApiClient.notifications.updatePreferences(input);
  },

  async getPushConfig(signal?: AbortSignal): Promise<NotificationPushConfigDto | null> {
    try {
      return await webApiClient.notifications.getPushConfig(signal);
    } catch {
      return null;
    }
  },

  async listDeviceTokens(signal?: AbortSignal): Promise<PushDeviceTokenDto[]> {
    try {
      return await webApiClient.notifications.listDeviceTokens(signal);
    } catch {
      return [];
    }
  },

  async registerDeviceToken(input: {
    platform: DevicePlatform;
    deviceToken: string;
    providerName?: 'fcm' | 'apns';
    deviceLabel?: string;
  }) {
    return webApiClient.notifications.registerDeviceToken(input);
  },

  async revokeDeviceToken(tokenId: string) {
    return webApiClient.notifications.revokeDeviceToken(tokenId);
  },

  filterNotifications(
    items: readonly PassengerNotification[],
    category: 'ALL' | 'RIDE_UPDATES' | 'ACCOUNT' | 'SYSTEM',
  ): PassengerNotification[] {
    if (category === 'ALL') return [...items];
    return items.filter((n) => n.category === category);
  },

  filterRideHistory(
    entries: readonly RideHistoryEntry[],
    statusTab: RideHistoryFilterTab,
    searchTerm: string,
  ): RideHistoryEntry[] {
    const q = searchTerm.trim().toLowerCase();
    return entries.filter((item) => {
      if (statusTab !== 'ALL' && item.status !== statusTab) {
        return false;
      }
      if (!q) return true;
      return (
        item.sourceName.toLowerCase().includes(q) ||
        item.destinationName.toLowerCase().includes(q) ||
        item.vehicleRegistration.toLowerCase().includes(q)
      );
    });
  },
};
