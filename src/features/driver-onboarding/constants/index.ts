import type {
  DriverDocumentKind,
  DriverOnboardingData,
  DriverOnboardingStep,
  DrivingExperienceOption,
  PreferredVehicleType,
  TransitAgency,
  VehicleOwnershipStatus,
} from '@/features/driver-onboarding/types';

export const DRIVER_ONBOARDING_STORAGE_KEY = 'ishaara.driver.onboarding.draft.v1';

export const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
] as const;

export const DRIVING_EXPERIENCE_OPTIONS: readonly {
  value: DrivingExperienceOption;
  label: string;
}[] = [
  { value: 'LESS_THAN_1_YEAR', label: 'Less than 1 year' },
  { value: '1_TO_3_YEARS', label: '1 – 3 years' },
  { value: 'MORE_THAN_3_YEARS', label: 'More than 3 years' },
];

export const PREFERRED_VEHICLE_OPTIONS: readonly {
  value: PreferredVehicleType;
  label: string;
}[] = [
  { value: 'BUS', label: 'Bus' },
  { value: 'VAN_MINI_BUS', label: 'Van / Mini Bus' },
  { value: 'BOTH', label: 'Both' },
];

export const EMERGENCY_RELATIONSHIPS = [
  'Father',
  'Mother',
  'Spouse',
  'Sibling',
  'Relative',
  'Colleague',
] as const;

export const VEHICLE_OWNERSHIP_OPTIONS: readonly {
  value: VehicleOwnershipStatus;
  label: string;
}[] = [
  { value: 'OWNED', label: 'Self Owned' },
  { value: 'LEASED', label: 'Leased / Financed' },
  { value: 'FAMILY_OWNED', label: 'Family Owned' },
];

export const DOCUMENT_REQUIREMENTS: Record<
  DriverDocumentKind,
  {
    title: string;
    description: string;
    required: boolean;
    accept: string;
    allowedMimeTypes: readonly string[];
    maxSizeBytes: number;
  }
> = {
  DRIVING_LICENSE: {
    title: 'Driving Licence',
    description: 'Front & back or clear digital copy (JPG, PNG, or PDF · max 5 MB)',
    required: true,
    accept: '.jpg,.jpeg,.png,.pdf',
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    maxSizeBytes: 5 * 1024 * 1024,
  },
  DRIVER_PHOTO: {
    title: 'Driver Photograph',
    description: 'Clear recent portrait photograph (JPG or PNG · max 5 MB)',
    required: true,
    accept: '.jpg,.jpeg,.png',
    allowedMimeTypes: ['image/jpeg', 'image/png'],
    maxSizeBytes: 5 * 1024 * 1024,
  },
  IDENTITY_DOC: {
    title: 'Identity Verification Document',
    description: 'Government photo ID such as Aadhaar, PAN, Passport, or Voter ID (JPG, PNG, PDF · max 5 MB)',
    required: true,
    accept: '.jpg,.jpeg,.png,.pdf',
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    maxSizeBytes: 5 * 1024 * 1024,
  },
};

/**
 * Clearly labeled demo fixtures matching the Figma agency directory (node 29:154).
 * Replaced by real backend agency directory API when connected.
 */
export const DEMO_TRANSIT_AGENCIES: readonly TransitAgency[] = [
  {
    id: 'demo-agency-jhansi-city',
    name: 'Jhansi City Transport',
    location: 'Jhansi, Uttar Pradesh',
    accentColor: 'red',
    iconKind: 'bus',
    fleetCountLabel: '25+ Buses (Demo)',
    routesCountLabel: '12 Routes (Demo)',
    isDemoFixture: true,
  },
  {
    id: 'demo-agency-bundelkhand',
    name: 'Bundelkhand Travels',
    location: 'Jhansi, Uttar Pradesh',
    accentColor: 'green',
    iconKind: 'leaf',
    fleetCountLabel: '10+ Buses (Demo)',
    routesCountLabel: '6 Routes (Demo)',
    isDemoFixture: true,
  },
  {
    id: 'demo-agency-shivam',
    name: 'Shivam Bus Service',
    location: 'Jhansi, Uttar Pradesh',
    accentColor: 'blue',
    iconKind: 'bus',
    fleetCountLabel: '18+ Buses (Demo)',
    routesCountLabel: '9 Routes (Demo)',
    isDemoFixture: true,
  },
  {
    id: 'demo-agency-surya',
    name: 'Surya Transport',
    location: 'Jhansi, Uttar Pradesh',
    accentColor: 'amber',
    iconKind: 'sun',
    fleetCountLabel: '30+ Buses (Demo)',
    routesCountLabel: '15 Routes (Demo)',
    isDemoFixture: true,
  },
];

export const STEP_ORDER_INDIVIDUAL: readonly DriverOnboardingStep[] = [
  'BASIC_DETAILS',
  'DRIVER_TYPE',
  'DETAILS_DOCUMENTS',
  'REVIEW',
];

export const STEP_ORDER_AGENCY: readonly DriverOnboardingStep[] = [
  'BASIC_DETAILS',
  'DRIVER_TYPE',
  'DETAILS_DOCUMENTS',
  'AGENCY_SELECTION',
  'REVIEW',
];

export function createInitialOnboardingData(): DriverOnboardingData {
  return {
    currentStep: 'BASIC_DETAILS',
    completedSteps: [],
    basicDetails: {
      fullName: '',
      countryCode: '+91',
      mobileNumber: '',
      dateOfBirth: '',
      address: '',
      usedCurrentLocation: false,
    },
    driverType: null,
    drivingDetails: {
      drivingExperience: '1_TO_3_YEARS',
      preferredVehicleType: 'BUS',
      drivingLicenseNumber: '',
    },
    emergencyContact: {
      contactName: '',
      phoneNumber: '',
      relationship: 'Father',
    },
    documents: {
      DRIVING_LICENSE: null,
      DRIVER_PHOTO: null,
      IDENTITY_DOC: null,
    },
    individualVehicleDetails: {
      vehicleType: 'BUS',
      registrationNumber: '',
      ownershipStatus: 'OWNED',
      vehicleModel: '',
      rcNumber: '',
      insuranceNumber: '',
      permitOrFitnessNumber: '',
    },
    agencySelection: null,
    applicationStatus: 'DRAFT',
    agencyMembershipStatus: 'NOT_JOINED',
    submittedAt: null,
    estimatedReviewTime: null,
    verificationRejectionReason: null,
    readinessConfirmed: false,
  };
}

