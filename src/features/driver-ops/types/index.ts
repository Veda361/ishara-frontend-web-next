import type {
  AgencyMembershipStatus,
  DriverType,
  DriverVerificationStatus,
} from '@/features/driver-onboarding/types';

export type RequestFilterTab = 'ALL' | 'NEARBY' | 'ON_ROUTE' | 'UPCOMING';

export type PassengerRequestStatus =
  | 'NEW_REQUEST'
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED';

export type RequestCategoryTag = 'NEARBY' | 'ON_ROUTE' | 'UPCOMING';

export interface PassengerRequest {
  id: string;
  passengerName: string;
  passengerAvatar: string;
  passengerRoleLabel: string;
  classOrDesignation: string;
  institutionName: string;
  contactPhone: string;
  status: PassengerRequestStatus;
  requestedAgo: string;
  categories: readonly RequestCategoryTag[];
  eligibleDriverType: DriverType | 'BOTH';
  agencyIdRequired?: string;
  pickupName: string;
  pickupAddress: string;
  pickupLandmark: string;
  estimatedPickupTime: string;
  pickupInMinutes: string;
  dropName: string;
  dropAddress: string;
  estimatedDropTime: string;
  distanceKm: number;
  estimatedDurationMin: number;
  passengerCountLabel: string;
  additionalNotes: string;
  declineReason?: string;
  linkedTripId?: string;
}

export type NotificationFilterCategory =
  | 'ALL'
  | 'RIDES'
  | 'PASSENGERS'
  | 'EARNINGS'
  | 'ALERTS';

export type NotificationGroup = 'TODAY' | 'YESTERDAY' | 'EARLIER';

export type NotificationIconTone =
  | 'green'
  | 'blue'
  | 'amber'
  | 'purple'
  | 'pink'
  | 'red';

export interface DriverNotification {
  id: string;
  category: Exclude<NotificationFilterCategory, 'ALL'>;
  group: NotificationGroup;
  groupDateLabel: string;
  iconKey:
    | 'check'
    | 'user_plus'
    | 'clock'
    | 'rupee'
    | 'star'
    | 'navigation'
    | 'users'
    | 'alert'
    | 'megaphone'
    | 'building';
  iconTone: NotificationIconTone;
  title: string;
  description: string;
  routeHint?: string;
  timeLabel: string;
  read: boolean;
  highlightSurface?: boolean;
  actionHref?: string;
  agencyOnly?: boolean;
}

export type EarningsDateRange = 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM_RANGE';
export type EarningsChartGranularity = 'DAY' | 'WEEK' | 'MONTH';

export interface EarningsBarPoint {
  id: string;
  label: string;
  subLabel: string;
  amountInr: number;
  ridesCount: number;
}

export interface EarningsBreakdownItem {
  id: 'base' | 'incentives' | 'extra';
  label: string;
  amountInr: number;
  percentage: number;
  color: string;
  pillBg: string;
  pillColor: string;
}

export interface EarningsTripRecord {
  id: string;
  passengerName: string;
  passengerAvatar: string;
  passengerRoleLabel: string;
  routeLabel: string;
  dateLabel: string;
  timeLabel: string;
  amountInr: number;
  status: 'COMPLETED' | 'SETTLED';
  linkedRequestId?: string;
}

export interface EarningsRangeDataset {
  range: EarningsDateRange;
  rangeLabel: string;
  totalInr: number;
  percentChangeLabel: string;
  completedRides: number;
  totalDrivingTime: string;
  totalDistanceKm: number;
  totalPassengers: number;
  breakdown: readonly EarningsBreakdownItem[];
  recentTrips: readonly EarningsTripRecord[];
}

export interface TrustedContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
}

export interface SosTriggerLog {
  id: string;
  triggeredAtIso: string;
  locationLabel: string;
  locationSource: 'BROWSER_GEO' | 'UNAVAILABLE' | 'DEMO_FALLBACK';
  note: string;
}

export interface DriverAvailabilityState {
  isOnline: boolean;
  activeRouteLabel: string;
  vehicleLabelOverride?: string;
}

export interface DriverCapabilities {
  driverType: DriverType;
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  isDriverApproved: boolean;
  isAgencyApproved: boolean;
  isAuthorizedToOperate: boolean;
  canAcceptIndividualRequests: boolean;
  canAcceptAgencyRequests: boolean;
  canManagePersonalVehicle: boolean;
  canViewAssignedVehicle: boolean;
  canViewPersonalEarnings: boolean;
  canViewAgencySettlements: boolean;
  canViewAgencyAnnouncements: boolean;
  canManagePersonalDocuments: boolean;
  canViewAgencyContact: boolean;
  restrictionReason: string | null;
}

