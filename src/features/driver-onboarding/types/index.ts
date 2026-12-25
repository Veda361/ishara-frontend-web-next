import type {
  DriverProfileDto,
  DriverVerificationDto,
} from '@ishaara/shared-types';

export type DriverType = 'INDIVIDUAL' | 'AGENCY';

export type DriverVerificationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACTION_REQUIRED';

export type AgencyMembershipStatus =
  | 'NOT_JOINED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

export type DriverOnboardingStep =
  | 'BASIC_DETAILS'
  | 'DRIVER_TYPE'
  | 'DETAILS_DOCUMENTS'
  | 'AGENCY_SELECTION'
  | 'REVIEW';

export type DrivingExperienceOption = 'LESS_THAN_1_YEAR' | '1_TO_3_YEARS' | 'MORE_THAN_3_YEARS';

export type PreferredVehicleType = 'BUS' | 'VAN_MINI_BUS' | 'BOTH';

export type VehicleOwnershipStatus = 'OWNED' | 'LEASED' | 'FAMILY_OWNED';

export type DriverDocumentKind = 'DRIVING_LICENSE' | 'DRIVER_PHOTO' | 'IDENTITY_DOC';

export interface DriverBasicDetails {
  fullName: string;
  countryCode: string;
  mobileNumber: string;
  dateOfBirth: string;
  address: string;
  usedCurrentLocation: boolean;
}

export interface DriverExperienceAndLicense {
  drivingExperience: DrivingExperienceOption;
  preferredVehicleType: PreferredVehicleType;
  drivingLicenseNumber: string;
}

export interface DriverEmergencyContact {
  contactName: string;
  phoneNumber: string;
  relationship: string;
}

export interface UploadedDocumentItem {
  kind: DriverDocumentKind;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  previewUrl: string | null;
  uploadState: 'IDLE' | 'UPLOADING' | 'UPLOADED' | 'ERROR';
  uploadProgress: number;
  errorMessage?: string;
  storageObjectId?: string;
  objectKey?: string;
  alreadySubmitted?: boolean;
  isMockUpload: boolean;
  /** True when restored from draft metadata after browser reload without binary file in memory. */
  needsReattach?: boolean;
}

export interface IndividualVehicleDetails {
  vehicleType: 'BUS' | 'VAN_MINI_BUS' | 'AUTO_SHUTTLE';
  registrationNumber: string;
  ownershipStatus: VehicleOwnershipStatus;
  vehicleModel: string;
  rcNumber: string;
  insuranceNumber: string;
  permitOrFitnessNumber: string;
}

export interface TransitAgency {
  id: string;
  name: string;
  location: string;
  accentColor: 'red' | 'green' | 'blue' | 'amber';
  iconKind: 'bus' | 'leaf' | 'sun';
  fleetCountLabel?: string;
  routesCountLabel?: string;
  isDemoFixture: boolean;
}

export interface AgencySelectionData {
  agencyId: string;
  agencyName: string;
  agencyLocation: string;
  fleetCountLabel?: string;
  routesCountLabel?: string;
  requestedAt?: string;
  assignedVehicleLabel?: string;
  assignedRouteLabel?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export interface ReadinessCheckItem {
  id: string;
  title: string;
  subtitle: string;
  ready: boolean;
}

export interface DriverOnboardingData {
  currentStep: DriverOnboardingStep;
  completedSteps: DriverOnboardingStep[];
  basicDetails: DriverBasicDetails;
  driverType: DriverType | null;
  drivingDetails: DriverExperienceAndLicense;
  emergencyContact: DriverEmergencyContact;
  documents: Record<DriverDocumentKind, UploadedDocumentItem | null>;
  individualVehicleDetails: IndividualVehicleDetails;
  agencySelection: AgencySelectionData | null;
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  submittedAt: string | null;
  estimatedReviewTime: string | null;
  verificationRejectionReason: string | null;
  readinessConfirmed: boolean;
  approvedVehiclesCount?: number;
  serverDriverProfile?: DriverProfileDto | null;
  serverVerification?: DriverVerificationDto | null;
}

export interface SessionRestoreStepState {
  id: 'account' | 'profile' | 'trips' | 'dashboard';
  label: string;
  status: 'PENDING' | 'LOADING' | 'DONE' | 'ERROR';
  detail: string;
}

