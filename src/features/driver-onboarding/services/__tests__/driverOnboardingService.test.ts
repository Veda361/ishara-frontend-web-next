import { IshaaraApiError } from '@ishaara/api-client';
import type { DriverProfileDto, UserProfileDto } from '@ishaara/shared-types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_ROUTES } from '@/config/routes';
import { resolveUserRouteDecision } from '@/features/auth/utils/routeDecision';
import {
  canAccessDriverDashboard,
  canPublishDriverJourneys,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import {
  validateDriverDetailsAndDocuments,
  validatePreSubmission,
} from '@/features/driver-onboarding/schemas/onboardingSchemas';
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
    vi.unstubAllEnvs();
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

  it('submits onboarding, uploads documents, and refuses submitted status without a persisted verification case', async () => {
    const updateUserSpy = vi
      .spyOn(webApiClient.users, 'updateMe')
      .mockResolvedValueOnce(makeUserDto());
    const onboardSpy = vi
      .spyOn(webApiClient.drivers, 'onboard')
      .mockResolvedValueOnce(makeDriverDto());
    const submitDocSpy = vi
      .spyOn(webApiClient.drivers, 'submitDocument')
      .mockResolvedValue({
        driverProfileId: 'dp-1',
        workflowStatus: 'PENDING_REVIEW',
        onboardingStatus: 'DOCUMENTS_SUBMITTED',
        isPlatformApproved: false,
        rejectionReason: null,
        activeCaseId: 'vc-1',
        documents: [],
      });
    vi.spyOn(webApiClient.drivers, 'getMe').mockResolvedValueOnce(
      makeDriverDto({
        onboardingStatus: 'DOCUMENTS_SUBMITTED',
        workflowStatus: 'PENDING_REVIEW',
      }),
    );
    vi.spyOn(webApiClient.drivers, 'getVerification').mockResolvedValueOnce({
      driverProfileId: 'dp-1',
      workflowStatus: 'PENDING_REVIEW',
      onboardingStatus: 'DOCUMENTS_SUBMITTED',
      isPlatformApproved: false,
      rejectionReason: null,
      activeCaseId: 'vc-1',
      documents: [],
    });
    vi.spyOn(webApiClient.vehicles, 'list').mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      meta: {},
    });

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
      documents: {
        DRIVING_LICENSE: {
          kind: 'DRIVING_LICENSE',
          fileName: 'dl.png',
          fileSizeBytes: 2048,
          mimeType: 'image/png',
          previewUrl: null,
          uploadState: 'UPLOADED',
          uploadProgress: 100,
          storageObjectId: 'so-dl',
          isMockUpload: false,
        },
        DRIVER_PHOTO: {
          kind: 'DRIVER_PHOTO',
          fileName: 'photo.png',
          fileSizeBytes: 2048,
          mimeType: 'image/png',
          previewUrl: null,
          uploadState: 'UPLOADED',
          uploadProgress: 100,
          storageObjectId: 'so-photo',
          objectKey: 'private/drivers/u1/profile_photo/p.png',
          isMockUpload: false,
        },
        IDENTITY_DOC: {
          kind: 'IDENTITY_DOC',
          fileName: 'id.png',
          fileSizeBytes: 2048,
          mimeType: 'image/png',
          previewUrl: null,
          uploadState: 'UPLOADED',
          uploadProgress: 100,
          storageObjectId: 'so-id',
          isMockUpload: false,
        },
      },
    };

    const res =
      await backendDriverOnboardingAdapter.submitOnboardingApplication(draft);
    expect(res.ok).toBe(true);
    expect(res.data?.applicationStatus).toBe('UNDER_REVIEW');
    expect(res.data?.verification?.activeCaseId).toBe('vc-1');
    expect(updateUserSpy).toHaveBeenCalledWith({ name: 'Vikram Singh' });
    expect(onboardSpy).toHaveBeenCalledWith({
      driverCategory: 'INDIVIDUAL',
      licenceReference: 'UP93-2026-1001',
      profilePhotoObjectKey: 'private/drivers/u1/profile_photo/p.png',
    });
    expect(submitDocSpy).toHaveBeenCalledTimes(3);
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

  it('requires documents and keeps PROFILE_COMPLETED without a VerificationCase in DRAFT status', async () => {
    const detailsRes = validateDriverDetailsAndDocuments({
      driverType: 'INDIVIDUAL',
      drivingDetails: {
        drivingExperience: '1_TO_3_YEARS',
        drivingLicenseNumber: 'UP93 20150012345',
        preferredVehicleType: 'BUS',
      },
      emergencyContact: {
        contactName: 'Ramesh Singh',
        phoneNumber: '9876543210',
        relationship: 'Sibling',
      },
      documents: {
        DRIVING_LICENSE: null,
        DRIVER_PHOTO: null,
        IDENTITY_DOC: null,
      },
      individualVehicleDetails: EMPTY_DRAFT.individualVehicleDetails,
    });
    expect(detailsRes.success).toBe(false);

    const draft: DriverOnboardingData = {
      ...EMPTY_DRAFT,
      driverType: 'INDIVIDUAL',
      basicDetails: {
        fullName: 'Vikram Singh',
        countryCode: '+91',
        mobileNumber: '9811112222',
        dateOfBirth: '1995-05-10',
        address: 'Jhansi, UP',
        usedCurrentLocation: false,
      },
      drivingDetails: {
        drivingExperience: '1_TO_3_YEARS',
        drivingLicenseNumber: 'UP93-2026-1001',
        preferredVehicleType: 'BUS',
      },
      emergencyContact: {
        contactName: 'Ramesh Singh',
        phoneNumber: '9876543210',
        relationship: 'Sibling',
      },
    };
    expect(validatePreSubmission(draft).success).toBe(false);

    vi.spyOn(webApiClient.users, 'updateMe').mockResolvedValueOnce(makeUserDto());
    const onboardedDto = makeDriverDto({
      onboardingStatus: 'PROFILE_COMPLETED',
      workflowStatus: 'NOT_SUBMITTED',
    });
    vi.spyOn(webApiClient.drivers, 'onboard').mockResolvedValueOnce(onboardedDto);
    vi.spyOn(webApiClient.drivers, 'getMe').mockResolvedValueOnce(onboardedDto);
    vi.spyOn(webApiClient.drivers, 'getVerification').mockResolvedValueOnce({
      driverProfileId: 'dp-1',
      workflowStatus: 'NOT_SUBMITTED',
      onboardingStatus: 'PROFILE_COMPLETED',
      isPlatformApproved: false,
      rejectionReason: null,
      activeCaseId: null,
      documents: [],
    });
    vi.spyOn(webApiClient.vehicles, 'list').mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      meta: {},
    });

    const submitRes =
      await backendDriverOnboardingAdapter.submitOnboardingApplication(draft);
    expect(submitRes.ok).toBe(false);
    expect(submitRes.code).toBe('VERIFICATION_NOT_SUBMITTED');

    const routeRes = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUserDto({ globalRole: 'INDIVIDUAL_DRIVER' }),
      passengerProfile: null,
      driverProfile: onboardedDto,
      targetPortal: 'DRIVER',
    });
    expect(routeRes.code).toBe('INDIVIDUAL_DRIVER_INCOMPLETE');
    expect(routeRes.redirectTo).toBe(APP_ROUTES.driver.onboarding);
  });

  it('restores APPROVED driver verification, submitted metadata, and unsubmitted UPLOADED draft docs across reload', async () => {
    const approvedUser = makeUserDto({
      id: 'usr-approved',
      globalRole: 'INDIVIDUAL_DRIVER',
      name: 'Vikram Approved',
    });
    const approvedDriver = makeDriverDto({
      id: 'dp-approved',
      userId: 'usr-approved',
      verificationStatus: 'VERIFIED',
      isPlatformApproved: true,
      workflowStatus: 'APPROVED',
      onboardingStatus: 'APPROVED',
      approvedAt: '2026-12-18T12:00:00.000Z',
    });

    vi.spyOn(webApiClient.drivers, 'getMe').mockResolvedValueOnce(approvedDriver);
    vi.spyOn(webApiClient.drivers, 'getVerification').mockResolvedValueOnce({
      driverProfileId: 'dp-approved',
      workflowStatus: 'APPROVED',
      onboardingStatus: 'APPROVED',
      isPlatformApproved: true,
      rejectionReason: null,
      activeCaseId: 'case-1',
      documents: [
        {
          id: 'doc-dl',
          documentType: 'DRIVING_LICENCE',
          storageObjectId: 'obj-dl',
          expiresAt: null,
          status: 'APPROVED',
          rejectionReason: null,
          createdAt: '2026-12-18T11:00:00.000Z',
        },
      ],
    });
    vi.spyOn(webApiClient.vehicles, 'list').mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      meta: {},
    });
    vi.spyOn(webApiClient.documents, 'listMine').mockResolvedValueOnce([
      {
        id: 'obj-dl',
        objectKey: 'drivers/dp-approved/driving-license/dl.pdf',
        mimeType: 'application/pdf',
        fileExtension: 'pdf',
        sizeBytes: 2822228,
        uploadStatus: 'UPLOADED',
        uploadedAt: '2026-12-18T10:55:00.000Z',
        createdAt: '2026-12-18T10:55:00.000Z',
        documentRecord: {
          id: 'doc-dl',
          documentType: 'DRIVING_LICENCE',
          status: 'APPROVED',
          rejectionReason: null,
        },
      },
      {
        id: 'obj-draft-id',
        objectKey: 'drivers/dp-approved/identity_card/aadhaar.png',
        mimeType: 'image/png',
        fileExtension: 'png',
        sizeBytes: 79988,
        uploadStatus: 'UPLOADED',
        uploadedAt: '2026-12-18T10:58:00.000Z',
        createdAt: '2026-12-18T10:58:00.000Z',
        documentRecord: null,
      },
    ]);

    const stateRes = await backendDriverOnboardingAdapter.fetchDriverState();
    expect(stateRes.ok).toBe(true);
    const hydrated = buildServerDriverSnapshot({
      user: approvedUser,
      driverProfile: stateRes.data!.driverProfile,
      verification: stateRes.data!.verification,
      approvedVehiclesCount: stateRes.data!.approvedVehiclesCount,
      uploadedObjects: stateRes.data!.uploadedObjects,
      currentDraft: EMPTY_DRAFT,
    });

    expect(hydrated.applicationStatus).toBe('APPROVED');
    expect(hydrated.serverDriverProfile?.verificationStatus).toBe('VERIFIED');
    expect(canAccessDriverDashboard(hydrated)).toBe(true);
    expect(canPublishDriverJourneys(hydrated)).toBe(false);
    expect(
      canPublishDriverJourneys({ ...hydrated, approvedVehiclesCount: 1 }),
    ).toBe(true);

    // Submitted doc gets its real storage metadata instead of hardcoded 0/application/pdf
    expect(hydrated.documents.DRIVING_LICENSE?.storageObjectId).toBe('obj-dl');
    expect(hydrated.documents.DRIVING_LICENSE?.fileSizeBytes).toBe(2822228);
    expect(hydrated.documents.DRIVING_LICENSE?.mimeType).toBe('application/pdf');
    expect(hydrated.documents.DRIVING_LICENSE?.alreadySubmitted).toBe(true);

    // Unsubmitted UPLOADED draft is restored too
    expect(hydrated.documents.IDENTITY_DOC?.storageObjectId).toBe('obj-draft-id');
    expect(hydrated.documents.IDENTITY_DOC?.fileSizeBytes).toBe(79988);
    expect(hydrated.documents.IDENTITY_DOC?.mimeType).toBe('image/png');
    expect(hydrated.documents.IDENTITY_DOC?.alreadySubmitted).toBe(false);

    vi.spyOn(webApiClient.documents, 'getDownloadUrl').mockResolvedValueOnce({
      storageObjectId: 'obj-dl',
      downloadUrl: 'https://storage.ishaara.test/signed/dl.pdf',
      expiresInSeconds: 300,
    });
    const download = await backendDriverOnboardingAdapter.getDocumentDownloadUrl('obj-dl');
    expect(download.ok).toBe(true);
    expect(download.data?.downloadUrl).toBe('https://storage.ishaara.test/signed/dl.pdf');
  });
});
