import { IshaaraApiError } from '@ishaara/api-client';
import type {
  AcceptInvitationResultDto,
  DriverProfileDto,
  DriverVerificationDto,
  InvitationValidationDto,
  RejectInvitationResultDto,
  UserProfileDto,
} from '@ishaara/shared-types';
import type {
  AgencyMembershipStatus,
  DriverDocumentKind,
  DriverOnboardingData,
  DriverVerificationStatus,
  TransitAgency,
  UploadedDocumentItem,
} from '@/features/driver-onboarding/types';
import { validateDocumentFile } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import { webApiClient } from '@/lib/api-client';

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
  isMock: boolean;
}

export interface SubmissionResult {
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  submittedAt: string;
  estimatedReviewTime: string;
  driverProfile: DriverProfileDto;
}

export interface SessionRestoreSummary {
  stepSummary: string;
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  driverProfile: DriverProfileDto | null;
  verification: DriverVerificationDto | null;
  approvedVehiclesCount: number;
}

export interface BackendDriverState {
  driverProfile: DriverProfileDto | null;
  verification: DriverVerificationDto | null;
  approvedVehiclesCount: number;
}

export function mapBackendVerificationStatus(
  profile: DriverProfileDto | null,
  verification?: DriverVerificationDto | null,
): DriverVerificationStatus {
  if (!profile) {
    return 'DRAFT';
  }

  const workflow = verification?.workflowStatus ?? profile.workflowStatus;
  const onboarding = verification?.onboardingStatus ?? profile.onboardingStatus;

  if (
    onboarding === 'SUSPENDED' ||
    workflow === 'SUSPENDED' ||
    profile.verificationStatus === 'SUSPENDED'
  ) {
    return 'REJECTED';
  }

  if (
    (profile.isPlatformApproved && workflow === 'APPROVED') ||
    (profile.driverCategory === 'AGENCY' &&
      profile.agencyAssociations.some(
        (a) =>
          a.isActive &&
          a.approvalStatus === 'VERIFIED' &&
          a.onboardingStatus === 'APPROVED',
      ))
  ) {
    return 'APPROVED';
  }

  if (workflow === 'REJECTED') {
    return 'REJECTED';
  }

  if (workflow === 'RESUBMISSION_REQUIRED') {
    return 'ACTION_REQUIRED';
  }

  if (
    workflow === 'UNDER_REVIEW' ||
    workflow === 'PENDING_REVIEW' ||
    onboarding === 'UNDER_REVIEW' ||
    onboarding === 'DOCUMENTS_SUBMITTED' ||
    onboarding === 'PROFILE_COMPLETED'
  ) {
    return 'UNDER_REVIEW';
  }

  return 'DRAFT';
}

export function mapAgencyMembershipStatus(
  user: UserProfileDto | null,
  profile: DriverProfileDto | null,
): AgencyMembershipStatus {
  const assoc = profile?.agencyAssociations[0];
  if (assoc) {
    if (!assoc.isActive || assoc.approvalStatus === 'SUSPENDED') {
      return 'REJECTED';
    }
    if (assoc.approvalStatus === 'VERIFIED' && assoc.onboardingStatus === 'APPROVED') {
      return 'APPROVED';
    }
    if (assoc.approvalStatus === 'REJECTED') {
      return 'REJECTED';
    }
    return 'PENDING';
  }

  const driverMembership = user?.agencyMemberships.find(
    (m) => m.role === 'AGENCY_DRIVER',
  );
  if (driverMembership) {
    if (driverMembership.status === 'SUSPENDED' || driverMembership.status === 'REVOKED') {
      return 'REJECTED';
    }
    return 'PENDING';
  }

  return 'NOT_JOINED';
}

export function buildServerDriverSnapshot(params: {
  user: UserProfileDto | null;
  driverProfile: DriverProfileDto | null;
  verification: DriverVerificationDto | null;
  approvedVehiclesCount: number;
  currentDraft: DriverOnboardingData;
}): DriverOnboardingData {
  const { user, driverProfile, verification, approvedVehiclesCount, currentDraft } = params;

  const baseName =
    user?.name && !/^User \d{4}$/.test(user.name.trim())
      ? user.name
      : currentDraft.basicDetails.fullName;
  const basePhone = user?.phoneNumber
    ? user.phoneNumber.replace(/^\+91/, '').replace(/\D/g, '').slice(-10)
    : currentDraft.basicDetails.mobileNumber;

  if (!driverProfile) {
    return {
      ...currentDraft,
      basicDetails: {
        ...currentDraft.basicDetails,
        fullName: baseName,
        mobileNumber: basePhone,
      },
      applicationStatus: 'DRAFT',
      agencyMembershipStatus: mapAgencyMembershipStatus(user, null),
      verificationRejectionReason: null,
      approvedVehiclesCount,
      serverDriverProfile: null,
      serverVerification: null,
    };
  }

  const assoc = driverProfile.agencyAssociations[0];
  const membershipStatus = mapAgencyMembershipStatus(user, driverProfile);
  const applicationStatus = mapBackendVerificationStatus(driverProfile, verification);

  return {
    ...currentDraft,
    driverType: driverProfile.driverCategory,
    basicDetails: {
      ...currentDraft.basicDetails,
      fullName: baseName,
      mobileNumber: basePhone,
    },
    drivingDetails: {
      ...currentDraft.drivingDetails,
      drivingLicenseNumber:
        driverProfile.licenceReference ?? currentDraft.drivingDetails.drivingLicenseNumber,
    },
    agencySelection: assoc
      ? {
          agencyId: assoc.agencyId,
          agencyName: assoc.agencyName,
          agencyLocation: 'Agency Partner Hub',
          fleetCountLabel: assoc.canPublishJourneys
            ? 'Authorized to publish journeys'
            : 'Assigned by agency policy',
          assignedVehicleLabel:
            approvedVehiclesCount > 0
              ? `${approvedVehiclesCount} verified vehicle(s) available`
              : 'Awaiting verified vehicle assignment',
          assignedRouteLabel: assoc.canPublishJourneys
            ? 'Journey publishing enabled by agency'
            : 'Publishing permission pending agency authorization',
          requestedAt: assoc.joinedAt ?? driverProfile.updatedAt,
          ...(driverProfile.rejectionReason
            ? { rejectionReason: driverProfile.rejectionReason }
            : {}),
        }
      : currentDraft.agencySelection,
    applicationStatus,
    agencyMembershipStatus: membershipStatus,
    verificationRejectionReason:
      verification?.rejectionReason ?? driverProfile.rejectionReason ?? null,
    submittedAt: driverProfile.updatedAt,
    estimatedReviewTime:
      applicationStatus === 'APPROVED'
        ? 'Verified'
        : applicationStatus === 'UNDER_REVIEW'
          ? 'Reviewed by ISHAARA verification team'
          : null,
    readinessConfirmed:
      applicationStatus === 'APPROVED' ? true : currentDraft.readinessConfirmed,
    approvedVehiclesCount,
    serverDriverProfile: driverProfile,
    serverVerification: verification,
  };
}

export interface DriverOnboardingService {
  readonly isMockAdapter: boolean;
  fetchDriverState(signal?: AbortSignal): Promise<ServiceResult<BackendDriverState>>;
  searchAgencies(query: string): Promise<ServiceResult<TransitAgency[]>>;
  uploadDocument(
    kind: DriverDocumentKind,
    file: File,
    onProgress?: (pct: number) => void,
  ): Promise<ServiceResult<UploadedDocumentItem>>;
  submitOnboardingApplication(
    data: DriverOnboardingData,
  ): Promise<ServiceResult<SubmissionResult>>;
  checkVerificationStatus(
    data: DriverOnboardingData,
  ): Promise<ServiceResult<SessionRestoreSummary>>;
  restoreStepProgress(
    data: DriverOnboardingData,
  ): Promise<ServiceResult<SessionRestoreSummary>>;
  inspectInvitation(
    token: string,
    signal?: AbortSignal,
  ): Promise<ServiceResult<InvitationValidationDto>>;
  acceptInvitation(
    token: string,
  ): Promise<ServiceResult<AcceptInvitationResultDto>>;
  rejectInvitation(
    token: string,
  ): Promise<ServiceResult<RejectInvitationResultDto>>;
}

export const backendDriverOnboardingAdapter: DriverOnboardingService = {
  isMockAdapter: false,

  async fetchDriverState(signal?: AbortSignal) {
    try {
      const driverProfile = await webApiClient.drivers.getMe(signal).catch((err: unknown) => {
        if (
          err instanceof IshaaraApiError &&
          (err.status === 404 || err.code === 'DRIVER_NOT_FOUND')
        ) {
          return null;
        }
        throw err;
      });

      if (!driverProfile) {
        return {
          ok: true,
          isMock: false,
          data: {
            driverProfile: null,
            verification: null,
            approvedVehiclesCount: 0,
          },
        };
      }

      const [verification, vehicles] = await Promise.all([
        webApiClient.drivers.getVerification(signal).catch(() => null),
        webApiClient.vehicles
          .list({ limit: 50 }, signal)
          .then((res) =>
            res.items.filter(
              (v) =>
                v.verificationStatus === 'APPROVED' &&
                v.operationalStatus === 'ACTIVE',
            ).length,
          )
          .catch(() => 0),
      ]);

      return {
        ok: true,
        isMock: false,
        data: {
          driverProfile,
          verification,
          approvedVehiclesCount: vehicles,
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'NETWORK_ERROR',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load driver onboarding state from server.',
      };
    }
  },

  async searchAgencies() {
    return {
      ok: true,
      isMock: false,
      data: [],
    };
  },

  async uploadDocument(kind, file, onProgress) {
    const validationError = validateDocumentFile(kind, file);
    if (validationError) {
      return {
        ok: false,
        error: validationError,
        isMock: false,
      };
    }
    onProgress?.(0);

    return {
      ok: false,
      isMock: false,
      error:
        'Secure presigned document upload is scheduled for Phase 7E. You can submit your onboarding profile now without attaching files.',
    };
  },

  async submitOnboardingApplication(data) {
    try {
      if (data.basicDetails.fullName.trim().length >= 2) {
        await webApiClient.users.updateMe({
          name: data.basicDetails.fullName.trim(),
        });
      }

      const driverProfile = await webApiClient.drivers.onboard({
        driverCategory: data.driverType === 'AGENCY' ? 'AGENCY' : 'INDIVIDUAL',
        ...(data.drivingDetails.drivingLicenseNumber.trim().length >= 4
          ? {
              licenceReference: data.drivingDetails.drivingLicenseNumber
                .trim()
                .toUpperCase(),
            }
          : {}),
      });

      const applicationStatus = mapBackendVerificationStatus(driverProfile);
      const agencyMembershipStatus = mapAgencyMembershipStatus(null, driverProfile);

      return {
        ok: true,
        isMock: false,
        data: {
          applicationStatus,
          agencyMembershipStatus,
          submittedAt: driverProfile.updatedAt,
          estimatedReviewTime: 'Reviewed by ISHAARA verification team',
          driverProfile,
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'ONBOARD_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to submit driver onboarding details.',
      };
    }
  },

  async checkVerificationStatus() {
    const stateRes = await backendDriverOnboardingAdapter.fetchDriverState();
    if (!stateRes.ok || !stateRes.data) {
      return {
        ok: false,
        isMock: false,
        error: stateRes.error ?? 'Failed to check verification status.',
      };
    }

    const { driverProfile, verification, approvedVehiclesCount } = stateRes.data;
    const applicationStatus = mapBackendVerificationStatus(
      driverProfile,
      verification,
    );
    const agencyMembershipStatus = mapAgencyMembershipStatus(null, driverProfile);

    return {
      ok: true,
      isMock: false,
      data: {
        stepSummary: driverProfile
          ? `Server status: ${driverProfile.onboardingStatus} / ${driverProfile.workflowStatus}`
          : 'Driver onboarding has not been started yet.',
        applicationStatus,
        agencyMembershipStatus,
        driverProfile,
        verification,
        approvedVehiclesCount,
      },
    };
  },

  async restoreStepProgress(data) {
    return backendDriverOnboardingAdapter.checkVerificationStatus(data);
  },

  async inspectInvitation(token, signal) {
    try {
      const cleanToken = token.trim();
      if (cleanToken.length < 16) {
        return {
          ok: false,
          isMock: false,
          code: 'INVALID_TOKEN_FORMAT',
          error: 'Enter the complete agency invitation token (at least 16 characters).',
        };
      }
      const data = await webApiClient.invitations.validate(cleanToken, signal);
      return {
        ok: true,
        isMock: false,
        data,
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'INVITATION_ERROR',
        error:
          err instanceof Error ? err.message : 'Unable to inspect agency invitation token.',
      };
    }
  },

  async acceptInvitation(token) {
    try {
      const cleanToken = token.trim();
      const data = await webApiClient.invitations.accept(cleanToken);
      return {
        ok: true,
        isMock: false,
        data,
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'INVITATION_ACCEPT_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to accept agency invitation.',
      };
    }
  },

  async rejectInvitation(token) {
    try {
      const cleanToken = token.trim();
      const data = await webApiClient.invitations.reject(cleanToken);
      return {
        ok: true,
        isMock: false,
        data,
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'INVITATION_REJECT_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to decline agency invitation.',
      };
    }
  },
};

export const driverOnboardingService: DriverOnboardingService =
  backendDriverOnboardingAdapter;
