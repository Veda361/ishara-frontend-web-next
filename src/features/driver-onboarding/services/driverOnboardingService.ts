import { IshaaraApiError } from '@ishaara/api-client';
import type {
  AcceptInvitationResultDto,
  DriverProfileDto,
  DriverVerificationDto,
  InvitationValidationDto,
  OwnedStorageDocumentDto,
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
  verification: DriverVerificationDto | null;
}

export interface SessionRestoreSummary {
  stepSummary: string;
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  driverProfile: DriverProfileDto | null;
  verification: DriverVerificationDto | null;
  approvedVehiclesCount: number;
  uploadedObjects?: OwnedStorageDocumentDto[];
}

export interface BackendDriverState {
  driverProfile: DriverProfileDto | null;
  verification: DriverVerificationDto | null;
  approvedVehiclesCount: number;
  uploadedObjects: OwnedStorageDocumentDto[];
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

  if (workflow === 'NOT_SUBMITTED') {
    return 'DRAFT';
  }

  if (
    workflow === 'UNDER_REVIEW' ||
    workflow === 'PENDING_REVIEW' ||
    onboarding === 'UNDER_REVIEW' ||
    onboarding === 'DOCUMENTS_SUBMITTED'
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
  uploadedObjects?: OwnedStorageDocumentDto[];
  currentDraft: DriverOnboardingData;
}): DriverOnboardingData {
  const {
    user,
    driverProfile,
    verification,
    approvedVehiclesCount,
    uploadedObjects = [],
    currentDraft,
  } = params;

  const uploadedById = new Map<string, OwnedStorageDocumentDto>();
  for (const obj of uploadedObjects) {
    uploadedById.set(obj.id, obj);
  }

  const unlinkedDraftByCategory = (category: string): OwnedStorageDocumentDto | null => {
    for (const obj of uploadedObjects) {
      if (!obj.documentRecord && obj.objectKey.includes(`/${category}/`)) {
        return obj;
      }
    }
    return null;
  };

  const baseName =
    user?.name && !/^User \d{4}$/.test(user.name.trim())
      ? user.name
      : currentDraft.basicDetails.fullName;
  const basePhone = user?.phoneNumber
    ? user.phoneNumber.replace(/^\+91/, '').replace(/\D/g, '').slice(-10)
    : currentDraft.basicDetails.mobileNumber;

  const restoreUnsubmittedDraft = (
    kind: DriverDocumentKind,
    category: string,
  ): UploadedDocumentItem | null => {
    const existing = currentDraft.documents[kind];
    if (existing) return existing;
    const draftObj = unlinkedDraftByCategory(category);
    if (!draftObj) return null;
    const nameFromKey = draftObj.objectKey.split('/').pop() ?? `${category}.${draftObj.fileExtension}`;
    return {
      kind,
      fileName: nameFromKey,
      fileSizeBytes: draftObj.sizeBytes,
      mimeType: draftObj.mimeType,
      previewUrl: null,
      uploadState: 'UPLOADED',
      uploadProgress: 100,
      storageObjectId: draftObj.id,
      objectKey: draftObj.objectKey,
      alreadySubmitted: false,
      isMockUpload: false,
    };
  };

  if (!driverProfile) {
    return {
      ...currentDraft,
      basicDetails: {
        ...currentDraft.basicDetails,
        fullName: baseName,
        mobileNumber: basePhone,
      },
      documents: {
        DRIVING_LICENSE: restoreUnsubmittedDraft('DRIVING_LICENSE', 'driving_licence'),
        DRIVER_PHOTO: restoreUnsubmittedDraft('DRIVER_PHOTO', 'driver_badge') ??
          restoreUnsubmittedDraft('DRIVER_PHOTO', 'profile_photo'),
        IDENTITY_DOC: restoreUnsubmittedDraft('IDENTITY_DOC', 'identity_card'),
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

  const serverDocMap = new Map<
    string,
    NonNullable<DriverVerificationDto['documents']>[number]
  >();
  for (const doc of verification?.documents ?? []) {
    if (!serverDocMap.has(doc.documentType)) {
      serverDocMap.set(doc.documentType, doc);
    }
  }

  const mergeServerDoc = (
    kind: DriverDocumentKind,
    docType: string,
    fallbackCategory: string,
  ): UploadedDocumentItem | null => {
    const existing = currentDraft.documents[kind];
    if (existing) {
      return existing;
    }
    const srv = serverDocMap.get(docType);
    if (!srv) {
      return restoreUnsubmittedDraft(kind, fallbackCategory);
    }
    const storageMeta = uploadedById.get(srv.storageObjectId);
    const needsCorrection =
      srv.status === 'RESUBMISSION_REQUIRED' || srv.status === 'REJECTED';
    return {
      kind,
      fileName: `${docType} (${srv.status})`,
      fileSizeBytes: storageMeta?.sizeBytes ?? 0,
      mimeType: storageMeta?.mimeType ?? 'application/octet-stream',
      previewUrl: null,
      uploadState: needsCorrection ? 'ERROR' : 'UPLOADED',
      uploadProgress: 100,
      ...(needsCorrection
        ? {
            errorMessage:
              srv.rejectionReason ??
              verification?.rejectionReason ??
              'Please upload a corrected document.',
          }
        : {}),
      storageObjectId: srv.storageObjectId,
      ...(storageMeta?.objectKey ? { objectKey: storageMeta.objectKey } : {}),
      alreadySubmitted: true,
      isMockUpload: false,
    };
  };

  const shouldResumeToDocuments =
    applicationStatus === 'DRAFT' &&
    driverProfile.onboardingStatus === 'PROFILE_COMPLETED' &&
    currentDraft.currentStep === 'BASIC_DETAILS';

  return {
    ...currentDraft,
    ...(shouldResumeToDocuments
      ? {
          currentStep: 'DETAILS_DOCUMENTS' as const,
          completedSteps: ['BASIC_DETAILS', 'DRIVER_TYPE'] as DriverOnboardingData['completedSteps'],
        }
      : {}),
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
    documents: {
      DRIVING_LICENSE: mergeServerDoc('DRIVING_LICENSE', 'DRIVING_LICENCE', 'driving_licence'),
      DRIVER_PHOTO:
        mergeServerDoc('DRIVER_PHOTO', 'DRIVER_BADGE', 'driver_badge') ??
        restoreUnsubmittedDraft('DRIVER_PHOTO', 'profile_photo'),
      IDENTITY_DOC: mergeServerDoc('IDENTITY_DOC', 'IDENTITY_CARD', 'identity_card'),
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
    submittedAt: applicationStatus === 'DRAFT' ? null : driverProfile.updatedAt,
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
  getDocumentDownloadUrl(
    storageObjectId: string,
    signal?: AbortSignal,
  ): Promise<ServiceResult<{ downloadUrl: string; expiresInSeconds: number }>>;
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
      const [driverProfile, uploadedObjects] = await Promise.all([
        webApiClient.drivers.getMe(signal).catch((err: unknown) => {
          if (
            err instanceof IshaaraApiError &&
            (err.status === 404 || err.code === 'DRIVER_NOT_FOUND')
          ) {
            return null;
          }
          throw err;
        }),
        webApiClient.documents.listMine({ scope: 'drivers', limit: 50 }, signal).catch(() => []),
      ]);

      if (!driverProfile) {
        return {
          ok: true,
          isMock: false,
          data: {
            driverProfile: null,
            verification: null,
            approvedVehiclesCount: 0,
            uploadedObjects,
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
          uploadedObjects,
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

  async getDocumentDownloadUrl(storageObjectId: string, signal?: AbortSignal) {
    try {
      const res = await webApiClient.documents.getDownloadUrl(storageObjectId, signal);
      return {
        ok: true,
        isMock: false,
        data: {
          downloadUrl: res.downloadUrl,
          expiresInSeconds: res.expiresInSeconds,
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'DOWNLOAD_URL_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to generate secure download link for this document.',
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

    try {
      onProgress?.(15);
      const uploadMeta =
        kind === 'DRIVER_PHOTO'
          ? { category: 'profile_photo', purpose: 'PROFILE_PHOTO' as const }
          : kind === 'DRIVING_LICENSE'
            ? { category: 'driving_licence', purpose: 'KYC_DOCUMENT' as const }
            : { category: 'identity_card', purpose: 'KYC_DOCUMENT' as const };

      const presigned = await webApiClient.documents.presignUpload({
        scope: 'drivers',
        category: uploadMeta.category,
        purpose: uploadMeta.purpose,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });

      onProgress?.(45);
      const putRes = await fetch(presigned.uploadUrl, {
        method: 'PUT',
        headers: presigned.requiredHeaders,
        body: file,
      });
      if (!putRes.ok) {
        return {
          ok: false,
          isMock: false,
          code: 'STORAGE_UPLOAD_FAILED',
          error: `Document storage upload failed (HTTP ${putRes.status}). Please retry.`,
        };
      }

      onProgress?.(75);
      let checksumSha256: string | undefined;
      if (typeof globalThis.crypto?.subtle?.digest === 'function') {
        const buffer = await file.arrayBuffer();
        const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
        checksumSha256 = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }

      await webApiClient.documents.confirmUpload(
        presigned.storageObjectId,
        checksumSha256 ? { checksumSha256 } : undefined,
      );

      onProgress?.(100);
      const previewUrl = file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : null;

      return {
        ok: true,
        isMock: false,
        data: {
          kind,
          fileName: file.name,
          fileSizeBytes: file.size,
          mimeType: file.type,
          previewUrl,
          uploadState: 'UPLOADED',
          uploadProgress: 100,
          storageObjectId: presigned.storageObjectId,
          objectKey: presigned.objectKey,
          alreadySubmitted: false,
          isMockUpload: false,
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        code: err instanceof IshaaraApiError ? err.code : 'UPLOAD_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to upload document to secure storage.',
      };
    }
  },

  async submitOnboardingApplication(data) {
    try {
      if (data.basicDetails.fullName.trim().length >= 2) {
        await webApiClient.users.updateMe({
          name: data.basicDetails.fullName.trim(),
        });
      }

      const licenceNum = data.drivingDetails.drivingLicenseNumber
        .trim()
        .toUpperCase();

      const photoKey = data.documents.DRIVER_PHOTO?.objectKey;
      const onboardedProfile = await webApiClient.drivers.onboard({
        driverCategory: data.driverType === 'AGENCY' ? 'AGENCY' : 'INDIVIDUAL',
        ...(licenceNum.length >= 4 ? { licenceReference: licenceNum } : {}),
        ...(photoKey ? { profilePhotoObjectKey: photoKey } : {}),
      });

      const docSubmissions: Array<{
        storageObjectId: string;
        documentType: 'DRIVING_LICENCE' | 'IDENTITY_CARD' | 'DRIVER_BADGE';
        documentNumber?: string;
      }> = [];

      const dlDoc = data.documents.DRIVING_LICENSE;
      if (
        dlDoc?.storageObjectId &&
        dlDoc.uploadState === 'UPLOADED' &&
        !dlDoc.alreadySubmitted
      ) {
        docSubmissions.push({
          storageObjectId: dlDoc.storageObjectId,
          documentType: 'DRIVING_LICENCE',
          ...(licenceNum.length >= 4 ? { documentNumber: licenceNum } : {}),
        });
      }

      const idDoc = data.documents.IDENTITY_DOC;
      if (
        idDoc?.storageObjectId &&
        idDoc.uploadState === 'UPLOADED' &&
        !idDoc.alreadySubmitted
      ) {
        docSubmissions.push({
          storageObjectId: idDoc.storageObjectId,
          documentType: 'IDENTITY_CARD',
        });
      }

      const badgeDoc = data.documents.DRIVER_PHOTO;
      if (
        badgeDoc?.storageObjectId &&
        badgeDoc.uploadState === 'UPLOADED' &&
        !badgeDoc.alreadySubmitted
      ) {
        docSubmissions.push({
          storageObjectId: badgeDoc.storageObjectId,
          documentType: 'DRIVER_BADGE',
        });
      }

      let lastVerification: DriverVerificationDto | null = null;
      for (const submission of docSubmissions) {
        lastVerification = await webApiClient.drivers.submitDocument(submission);
      }

      const stateRes = await backendDriverOnboardingAdapter.fetchDriverState();
      const driverProfile = stateRes.data?.driverProfile ?? onboardedProfile;
      const verification = stateRes.data?.verification ?? lastVerification;

      if (
        !verification?.activeCaseId ||
        driverProfile.workflowStatus === 'NOT_SUBMITTED'
      ) {
        return {
          ok: false,
          isMock: false,
          code: 'VERIFICATION_NOT_SUBMITTED',
          error:
            'Profile completed. Please upload and submit your required documents to start verification.',
        };
      }

      const applicationStatus = mapBackendVerificationStatus(
        driverProfile,
        verification,
      );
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
          verification,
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

    const { driverProfile, verification, approvedVehiclesCount, uploadedObjects } = stateRes.data;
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
        uploadedObjects,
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
