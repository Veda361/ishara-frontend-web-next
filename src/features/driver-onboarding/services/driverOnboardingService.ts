import { DEMO_TRANSIT_AGENCIES } from '@/features/driver-onboarding/constants';
import type {
  AgencyMembershipStatus,
  DriverDocumentKind,
  DriverOnboardingData,
  DriverVerificationStatus,
  TransitAgency,
  UploadedDocumentItem,
} from '@/features/driver-onboarding/types';

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  isMock: boolean;
}

export interface SubmissionResult {
  applicationStatus: DriverVerificationStatus;
  agencyMembershipStatus: AgencyMembershipStatus;
  submittedAt: string;
  estimatedReviewTime: string | null;
}

export interface SessionRestoreSummary {
  accountChecked: boolean;
  profileLoaded: boolean;
  tripsChecked: boolean;
  dashboardReady: boolean;
  recommendedRoute: string;
}

export interface DriverOnboardingService {
  readonly isMockAdapter: boolean;
  searchAgencies(query: string): Promise<ServiceResult<readonly TransitAgency[]>>;
  uploadDocument(
    kind: DriverDocumentKind,
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<ServiceResult<UploadedDocumentItem>>;
  submitOnboardingApplication(
    data: DriverOnboardingData,
  ): Promise<ServiceResult<SubmissionResult>>;
  checkVerificationStatus(
    data: DriverOnboardingData,
  ): Promise<
    ServiceResult<{
      applicationStatus: DriverVerificationStatus;
      agencyMembershipStatus: AgencyMembershipStatus;
    }>
  >;
  restoreStepProgress(step: 'account' | 'profile' | 'trips' | 'dashboard'): Promise<ServiceResult<boolean>>;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Isolated mock driver onboarding service adapter.
 * No fake production backend calls or hardcoded auto-approvals are issued.
 */
export const mockDriverOnboardingAdapter: DriverOnboardingService = {
  isMockAdapter: true,

  async searchAgencies(query) {
    await delay(220);
    const term = query.trim().toLowerCase();
    if (!term) {
      return {
        ok: true,
        isMock: true,
        data: DEMO_TRANSIT_AGENCIES,
      };
    }

    const filtered = DEMO_TRANSIT_AGENCIES.filter(
      (agency) =>
        agency.name.toLowerCase().includes(term) ||
        agency.location.toLowerCase().includes(term),
    );

    return {
      ok: true,
      isMock: true,
      data: filtered,
    };
  },

  async uploadDocument(kind, file, onProgress) {
    // Explicit simulation trigger for QA error testing
    if (file.name.toLowerCase().includes('fail')) {
      onProgress?.(40);
      await delay(220);
      return {
        ok: false,
        isMock: true,
        error: `Mock upload failed for ${file.name}. Please retry with a valid document.`,
      };
    }

    onProgress?.(35);
    await delay(140);
    onProgress?.(75);
    await delay(140);
    onProgress?.(100);

    const previewUrl =
      file.type.startsWith('image/') && typeof URL !== 'undefined'
        ? URL.createObjectURL(file)
        : null;

    return {
      ok: true,
      isMock: true,
      data: {
        kind,
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type,
        previewUrl,
        uploadState: 'UPLOADED',
        uploadProgress: 100,
        isMockUpload: true,
        needsReattach: false,
      },
    };
  },

  async submitOnboardingApplication(data) {
    await delay(420);
    const nowIso = new Date().toISOString();

    return {
      ok: true,
      isMock: true,
      data: {
        applicationStatus: 'UNDER_REVIEW',
        agencyMembershipStatus:
          data.driverType === 'AGENCY' ? 'PENDING' : 'NOT_JOINED',
        submittedAt: nowIso,
        // Returned as configured adapter metadata, never fabricated as live SLA guarantee
        estimatedReviewTime: '1–2 working days (configured review window)',
      },
    };
  },

  async checkVerificationStatus(data) {
    await delay(260);
    return {
      ok: true,
      isMock: true,
      data: {
        applicationStatus: data.applicationStatus,
        agencyMembershipStatus: data.agencyMembershipStatus,
      },
    };
  },

  async restoreStepProgress() {
    await delay(180);
    return {
      ok: true,
      isMock: true,
      data: true,
    };
  },
};

export const driverOnboardingService: DriverOnboardingService =
  mockDriverOnboardingAdapter;

