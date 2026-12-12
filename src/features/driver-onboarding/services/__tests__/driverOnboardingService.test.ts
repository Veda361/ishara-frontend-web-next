import { IshaaraApiError } from '@ishaara/api-client';
import type { DriverProfileDto, UserProfileDto } from '@ishaara/shared-types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  canAccessDriverDashboard,
  canPublishDriverJourneys,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import {
  backendDriverOnboardingAdapter,
  buildServerDriverSnapshot,
  mapBackendVerificationStatus,
} from '@/features/driver-onboarding/services/driverOnboardingService';
import type { DriverOnboardingData } from '@/features/driver-onboarding/types';
import { webApiClient } from '@/lib/api-client';

function makeDriverDto(
  overrides: Partial<DriverProfileDto> = {},
): DriverProfileDto {
  return {
    id: 'drv-1',
    userId: 'usr-1',
    driverCategory: 'INDIVIDUAL',
    licenceReference: 'UP93-2026-1001',
    licenceExpiresAt: null,
    profilePhotoObjectKey: null,
    verificationStatus: 'UNVERIFIED',
    isPlatformApproved: false,
    workflowStatus: 'NOT_SUBMITTED',
    onboardingStatus: 'PROFILE_COMPLETED',
    isAvailable: false,
    rejectionReason: null,
    approvedAt: null,
    agencyAssociations: [],
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    ...overrides,
  };
}

function makeUserDto(overrides: Partial<UserProfileDto> = {}): UserProfileDto {
  return {
    id: 'usr-1',
    name: 'Vikram Singh',
    email: 'driver@ishaara.test',
    emailVerified: true,
    phoneNumber: '+919811112222',
    phoneNumberVerified: true,
    globalRole: 'PASSENGER',
    accountStatus: 'ACTIVE',
    image: null,
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    agencyMemberships: [],
    ...overrides,
  };
}

const EMPTY_DRAFT: DriverOnboardingData = {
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
    drivingLicenseNumber: '',
    preferredVehicleType: 'BUS',
  },
  emergencyContact: {
    contactName: '',
    phoneNumber: '',
    relationship: 'Parent',
  },
  documents: {
    DRIVING_LICENSE: null,
    DRIVER_PHOTO: null,
    IDENTITY_DOC: null,
  },
  individualVehicleDetails: {
    vehicleType: 'BUS',
    registrationNumber: '',
    vehicleModel: '',
    ownershipStatus: 'OWNED',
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

describe('Phase 7C driver onboarding & invitation workflows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores missing driver profile cleanly (404 DRIVER_NOT_FOUND -> DRAFT) and preserves rejection reasons', async () => {
    vi.spyOn(webApiClient.drivers, 'getMe').mockRejectedValueOnce(
      new IshaaraApiError({
        message: 'Driver profile has not been initialized',
        status: 404,
        code: 'DRIVER_NOT_FOUND',
      }),
    );

    const missing = await backendDriverOnboardingAdapter.fetchDriverState();
    expect(missing.ok).toBe(true);
    expect(missing.data?.driverProfile).toBeNull();

    const rejectedDto = makeDriverDto({
      workflowStatus: 'REJECTED',
      onboardingStatus: 'REJECTED',
      rejectionReason: 'Blurred licence scan',
    });
    expect(mapBackendVerificationStatus(rejectedDto)).toBe('REJECTED');

    const snapshot = buildServerDriverSnapshot({
      user: makeUserDto(),
      driverProfile: rejectedDto,
      verification: null,
      approvedVehiclesCount: 0,
      currentDraft: EMPTY_DRAFT,
    });
    expect(snapshot.applicationStatus).toBe('REJECTED');
    expect(snapshot.verificationRejectionReason).toBe('Blurred licence scan');
    expect(canAccessDriverDashboard(snapshot)).toBe(false);
    expect(canPublishDriverJourneys(snapshot)).toBe(false);
  });

  it('enforces server-only approval and vehicle/agency permission before dashboard or publishing', () => {
    const approvedIndividual = buildServerDriverSnapshot({
      user: makeUserDto({ globalRole: 'INDIVIDUAL_DRIVER' }),
      driverProfile: makeDriverDto({
        isPlatformApproved: true,
        workflowStatus: 'APPROVED',
        onboardingStatus: 'APPROVED',
        verificationStatus: 'VERIFIED',
      }),
      verification: null,
      approvedVehiclesCount: 1,
      currentDraft: EMPTY_DRAFT,
    });
    expect(canAccessDriverDashboard(approvedIndividual)).toBe(true);
    expect(canPublishDriverJourneys(approvedIndividual)).toBe(true);

    const agencyWithoutPublishPerm = buildServerDriverSnapshot({
      user: makeUserDto({
        agencyMemberships: [
          {
            agencyId: 'ag-1',
            agencyName: 'Campus Travels',
            role: 'AGENCY_DRIVER',
            status: 'ACTIVE',
            isActive: true,
          },
        ],
      }),
      driverProfile: makeDriverDto({
        driverCategory: 'AGENCY',
        onboardingStatus: 'APPROVED',
        agencyAssociations: [
          {
            agencyId: 'ag-1',
            agencyName: 'Campus Travels',
            approvalStatus: 'VERIFIED',
            onboardingStatus: 'APPROVED',
            canPublishJourneys: false,
            isActive: true,
          },
        ],
      }),
      verification: null,
      approvedVehiclesCount: 1,
      currentDraft: EMPTY_DRAFT,
    });
    expect(canAccessDriverDashboard(agencyWithoutPublishPerm)).toBe(true);
    expect(canPublishDriverJourneys(agencyWithoutPublishPerm)).toBe(false);
  });

  it('submits onboarding to /drivers/onboard without sending privileged fields', async () => {
    const updateUserSpy = vi
      .spyOn(webApiClient.users, 'updateMe')
      .mockResolvedValueOnce(makeUserDto());
    const onboardSpy = vi
      .spyOn(webApiClient.drivers, 'onboard')
      .mockResolvedValueOnce(makeDriverDto());

    const draft: DriverOnboardingData = {
      ...EMPTY_DRAFT,
      driverType: 'INDIVIDUAL',
      basicDetails: {
        ...EMPTY_DRAFT.basicDetails,
        fullName: 'Vikram Singh',
      },
      drivingDetails: {
        ...EMPTY_DRAFT.drivingDetails,
        drivingLicenseNumber: 'up93-2026-1001',
      },
    };

    const res =
      await backendDriverOnboardingAdapter.submitOnboardingApplication(draft);
    expect(res.ok).toBe(true);
    expect(updateUserSpy).toHaveBeenCalledWith({ name: 'Vikram Singh' });
    expect(onboardSpy).toHaveBeenCalledWith({
      driverCategory: 'INDIVIDUAL',
      licenceReference: 'UP93-2026-1001',
    });
  });

  it('validates, accepts, and normalizes agency invitation error codes cleanly', async () => {
    const shortRes =
      await backendDriverOnboardingAdapter.inspectInvitation('too-short');
    expect(shortRes.ok).toBe(false);
    expect(shortRes.code).toBe('INVALID_TOKEN_FORMAT');

    vi.spyOn(webApiClient.invitations, 'validate').mockResolvedValueOnce({
      valid: true,
      status: 'PENDING',
      agencyId: 'ag-1',
      agencyName: 'Campus Express',
      agencySlug: 'campus-express',
      targetRole: 'AGENCY_DRIVER',
      expiresAt: '2026-12-20T00:00:00.000Z',
    });

    const validRes = await backendDriverOnboardingAdapter.inspectInvitation(
      'valid-agency-token-123456',
    );
    expect(validRes.ok).toBe(true);
    expect(validRes.data?.agencyName).toBe('Campus Express');

    vi.spyOn(webApiClient.invitations, 'accept').mockRejectedValueOnce(
      new IshaaraApiError({
        message: 'Identity mismatch',
        status: 403,
        code: 'INVITATION_IDENTITY_MISMATCH',
      }),
    );

    const mismatchRes = await backendDriverOnboardingAdapter.acceptInvitation(
      'valid-agency-token-123456',
    );
    expect(mismatchRes.ok).toBe(false);
    expect(mismatchRes.code).toBe('INVITATION_IDENTITY_MISMATCH');
  });
});
