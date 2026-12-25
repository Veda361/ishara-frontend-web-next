'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  DriverProfileDto,
  DriverVerificationDto,
} from '@ishaara/shared-types';
import { APP_ROUTES, type AppRoutePath } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  buildServerDriverSnapshot,
  driverOnboardingService,
  type SessionRestoreSummary,
} from '@/features/driver-onboarding/services/driverOnboardingService';
import type {
  AgencyMembershipStatus,
  AgencySelectionData,
  DriverBasicDetails,
  DriverDocumentKind,
  DriverEmergencyContact,
  DriverExperienceAndLicense,
  DriverOnboardingData,
  DriverOnboardingStep,
  DriverType,
  DriverVerificationStatus,
  IndividualVehicleDetails,
  UploadedDocumentItem,
} from '@/features/driver-onboarding/types';

const LEGACY_STORAGE_KEY = 'ishaara.driver.onboarding.v1';

const INITIAL_DATA: DriverOnboardingData = {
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
  approvedVehiclesCount: 0,
  serverDriverProfile: null,
  serverVerification: null,
};

export function canAccessDriverReadiness(data: DriverOnboardingData): boolean {
  if (data.applicationStatus !== 'APPROVED') return false;
  if (data.driverType === 'INDIVIDUAL') {
    return Boolean(
      data.serverDriverProfile?.isPlatformApproved &&
        data.serverDriverProfile.workflowStatus === 'APPROVED',
    );
  }
  if (data.driverType === 'AGENCY') {
    return (
      data.agencyMembershipStatus === 'APPROVED' &&
      Boolean(
        data.serverDriverProfile?.agencyAssociations.some(
          (a) =>
            a.isActive &&
            a.approvalStatus === 'VERIFIED' &&
            a.onboardingStatus === 'APPROVED',
        ),
      )
    );
  }
  return false;
}

export function canAccessDriverDashboard(data: DriverOnboardingData): boolean {
  return canAccessDriverReadiness(data);
}

export function canPublishDriverJourneys(data: DriverOnboardingData): boolean {
  if (!canAccessDriverDashboard(data)) return false;
  if (data.driverType === 'INDIVIDUAL') {
    return (data.approvedVehiclesCount ?? 0) > 0;
  }
  if (data.driverType === 'AGENCY') {
    const canPublishAssoc = Boolean(
      data.serverDriverProfile?.agencyAssociations.some(
        (a) =>
          a.isActive &&
          a.approvalStatus === 'VERIFIED' &&
          a.onboardingStatus === 'APPROVED' &&
          a.canPublishJourneys,
      ),
    );
    return canPublishAssoc && (data.approvedVehiclesCount ?? 0) > 0;
  }
  return false;
}

export function getDriverResumeDestination(data: DriverOnboardingData): AppRoutePath {
  if (data.applicationStatus === 'DRAFT') {
    return APP_ROUTES.driver.onboarding;
  }
  if (data.applicationStatus !== 'APPROVED') {
    return data.driverType === 'AGENCY'
      ? APP_ROUTES.driver.agencyStatus
      : APP_ROUTES.driver.status;
  }
  if (data.driverType === 'AGENCY' && data.agencyMembershipStatus !== 'APPROVED') {
    return APP_ROUTES.driver.agencyStatus;
  }
  if (!data.readinessConfirmed) {
    return APP_ROUTES.driver.readiness;
  }
  return APP_ROUTES.driver.dashboard;
}

interface DriverOnboardingContextValue {
  data: DriverOnboardingData;
  hydrated: boolean;
  serverError: string | null;
  editReturnToReview: boolean;
  currentStepNumber: number;
  totalSteps: number;
  goToStep: (step: DriverOnboardingStep, options?: { fromReview?: boolean }) => void;
  startEditFromReview: (step: DriverOnboardingStep) => void;
  saveBasicDetails: (details: DriverBasicDetails) => void;
  saveDriverType: (driverType: DriverType) => void;
  saveAgencySelection: (agency: AgencySelectionData) => void;
  saveDetailsAndDocuments: (payload: {
    drivingDetails: DriverExperienceAndLicense;
    emergencyContact: DriverEmergencyContact;
    individualVehicleDetails?: IndividualVehicleDetails;
  }) => void;
  setDocumentItem: (kind: DriverDocumentKind, doc: UploadedDocumentItem | null) => void;
  markSubmitted: (payload: {
    applicationStatus: DriverVerificationStatus;
    agencyMembershipStatus: AgencyMembershipStatus;
    submittedAt: string;
    estimatedReviewTime: string;
    driverProfile?: DriverProfileDto;
    verification?: DriverVerificationDto | null;
  }) => void;
  applyServerRestoreSummary: (summary: SessionRestoreSummary) => void;
  syncFromServer: () => Promise<void>;
  confirmReadiness: () => void;
  requestAgencyReapply: () => void;
  resetOnboardingDraft: () => void;
}

const DriverOnboardingContext = createContext<DriverOnboardingContextValue | null>(null);

export function DriverOnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    hydrated: sessionHydrated,
    sessionStatus,
    user,
    driverProfile,
    setDriverProfile,
    refreshServerSession,
  } = useAuthSession();

  const [data, setData] = useState<DriverOnboardingData>(INITIAL_DATA);
  const [driverHydrated, setDriverHydrated] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [editReturnToReview, setEditReturnToReview] = useState(false);
  const activeUserIdRef = useRef<string | null>(null);

  const syncFromServer = useCallback(async () => {
    if (sessionStatus !== 'authenticated') {
      activeUserIdRef.current = null;
      setData(INITIAL_DATA);
      setServerError(null);
      return;
    }

    const res = await driverOnboardingService.fetchDriverState();
    if (!res.ok || !res.data) {
      setServerError(
        res.error ?? 'Unable to load driver onboarding status from server.',
      );
      return;
    }

    setServerError(null);
    setDriverProfile(res.data.driverProfile);
    setData((prev) =>
      buildServerDriverSnapshot({
        user,
        driverProfile: res.data!.driverProfile,
        verification: res.data!.verification,
        approvedVehiclesCount: res.data!.approvedVehiclesCount,
        uploadedObjects: res.data!.uploadedObjects,
        currentDraft: prev,
      }),
    );
  }, [sessionStatus, setDriverProfile, user]);

  useEffect(() => {
    // Purge legacy client-only storage so local storage cannot forge verification or approval state.
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!sessionHydrated) return;

    const currentUserId = user?.id ?? null;
    if (sessionStatus !== 'authenticated' || !currentUserId) {
      activeUserIdRef.current = null;
      setData(INITIAL_DATA);
      setServerError(null);
      setDriverHydrated(true);
      return;
    }

    // Clear previous account's in-memory onboarding state immediately on user switch.
    const switchedAccount = activeUserIdRef.current !== currentUserId;
    activeUserIdRef.current = currentUserId;
    if (switchedAccount) {
      setDriverHydrated(false);
      setData(INITIAL_DATA);
    }

    const controller = new AbortController();
    void driverOnboardingService
      .fetchDriverState(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.ok && res.data) {
          setServerError(null);
          setData((prev) =>
            buildServerDriverSnapshot({
              user,
              driverProfile: res.data!.driverProfile ?? driverProfile,
              verification: res.data!.verification,
              approvedVehiclesCount: res.data!.approvedVehiclesCount,
              uploadedObjects: res.data!.uploadedObjects,
              currentDraft: switchedAccount ? INITIAL_DATA : prev,
            }),
          );
        } else {
          setServerError(res.error ?? null);
          setData((prev) =>
            buildServerDriverSnapshot({
              user,
              driverProfile,
              verification: null,
              approvedVehiclesCount: 0,
              currentDraft: switchedAccount ? INITIAL_DATA : prev,
            }),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDriverHydrated(true);
        }
      });

    return () => controller.abort();
  }, [driverProfile, sessionHydrated, sessionStatus, user]);

  const totalSteps = useMemo(() => {
    return data.driverType === 'INDIVIDUAL' ? 4 : 5;
  }, [data.driverType]);

  const currentStepNumber = useMemo(() => {
    if (data.currentStep === 'BASIC_DETAILS') return 1;
    if (data.currentStep === 'DRIVER_TYPE') return 2;
    if (data.driverType === 'INDIVIDUAL') {
      if (data.currentStep === 'DETAILS_DOCUMENTS') return 3;
      return 4;
    }
    if (data.currentStep === 'AGENCY_SELECTION') return 3;
    if (data.currentStep === 'DETAILS_DOCUMENTS') return 4;
    return 5;
  }, [data.currentStep, data.driverType]);

  const goToStep = useCallback(
    (step: DriverOnboardingStep, options?: { fromReview?: boolean }) => {
      if (options?.fromReview !== undefined) {
        setEditReturnToReview(options.fromReview);
      }
      setData((prev) => ({ ...prev, currentStep: step }));
    },
    [],
  );

  const startEditFromReview = useCallback((step: DriverOnboardingStep) => {
    setEditReturnToReview(true);
    setData((prev) => ({ ...prev, currentStep: step }));
  }, []);

  const saveBasicDetails = useCallback(
    (basicDetails: DriverBasicDetails) => {
      setData((prev) => {
        const completed = new Set(prev.completedSteps);
        completed.add('BASIC_DETAILS');
        return {
          ...prev,
          basicDetails,
          completedSteps: Array.from(completed),
          currentStep: editReturnToReview ? 'REVIEW' : 'DRIVER_TYPE',
        };
      });
      setEditReturnToReview(false);
    },
    [editReturnToReview],
  );

  const saveDriverType = useCallback(
    (driverType: DriverType) => {
      setData((prev) => {
        const completed = new Set(prev.completedSteps);
        completed.add('DRIVER_TYPE');
        const nextStep: DriverOnboardingStep = editReturnToReview
          ? 'REVIEW'
          : driverType === 'INDIVIDUAL'
            ? 'DETAILS_DOCUMENTS'
            : 'AGENCY_SELECTION';

        return {
          ...prev,
          driverType,
          completedSteps: Array.from(completed),
          currentStep: nextStep,
        };
      });
      setEditReturnToReview(false);
    },
    [editReturnToReview],
  );

  const saveAgencySelection = useCallback(
    (agencySelection: AgencySelectionData) => {
      setData((prev) => {
        const completed = new Set(prev.completedSteps);
        completed.add('AGENCY_SELECTION');
        return {
          ...prev,
          driverType: 'AGENCY',
          agencySelection,
          agencyMembershipStatus:
            prev.agencyMembershipStatus === 'APPROVED' ? 'APPROVED' : 'PENDING',
          completedSteps: Array.from(completed),
          currentStep: editReturnToReview ? 'REVIEW' : 'DETAILS_DOCUMENTS',
        };
      });
      setEditReturnToReview(false);
    },
    [editReturnToReview],
  );

  const saveDetailsAndDocuments = useCallback(
    (payload: {
      drivingDetails: DriverExperienceAndLicense;
      emergencyContact: DriverEmergencyContact;
      individualVehicleDetails?: IndividualVehicleDetails;
    }) => {
      setData((prev) => {
        const completed = new Set(prev.completedSteps);
        completed.add('DETAILS_DOCUMENTS');
        return {
          ...prev,
          drivingDetails: payload.drivingDetails,
          emergencyContact: payload.emergencyContact,
          individualVehicleDetails:
            payload.individualVehicleDetails ?? prev.individualVehicleDetails,
          completedSteps: Array.from(completed),
          currentStep: 'REVIEW',
        };
      });
      setEditReturnToReview(false);
    },
    [],
  );

  const setDocumentItem = useCallback(
    (kind: DriverDocumentKind, doc: UploadedDocumentItem | null) => {
      setData((prev) => ({
        ...prev,
        documents: {
          ...prev.documents,
          [kind]: doc,
        },
      }));
    },
    [],
  );

  const markSubmitted = useCallback(
    (payload: {
      applicationStatus: DriverVerificationStatus;
      agencyMembershipStatus: AgencyMembershipStatus;
      submittedAt: string;
      estimatedReviewTime: string;
      driverProfile?: DriverProfileDto;
      verification?: DriverVerificationDto | null;
    }) => {
      if (payload.driverProfile) {
        setDriverProfile(payload.driverProfile);
      }
      setData((prev) => ({
        ...prev,
        applicationStatus: payload.applicationStatus,
        agencyMembershipStatus: payload.agencyMembershipStatus,
        submittedAt: payload.submittedAt,
        estimatedReviewTime: payload.estimatedReviewTime,
        serverDriverProfile: payload.driverProfile ?? prev.serverDriverProfile,
        serverVerification: payload.verification ?? prev.serverVerification,
      }));
      void refreshServerSession();
    },
    [refreshServerSession, setDriverProfile],
  );

  const applyServerRestoreSummary = useCallback(
    (summary: SessionRestoreSummary) => {
      setDriverProfile(summary.driverProfile);
      setData((prev) =>
        buildServerDriverSnapshot({
          user,
          driverProfile: summary.driverProfile,
          verification: summary.verification,
          approvedVehiclesCount: summary.approvedVehiclesCount,
          uploadedObjects: summary.uploadedObjects,
          currentDraft: prev,
        }),
      );
    },
    [setDriverProfile, user],
  );

  const confirmReadiness = useCallback(() => {
    setData((prev) => ({
      ...prev,
      readinessConfirmed: canAccessDriverReadiness(prev),
    }));
  }, []);

  const requestAgencyReapply = useCallback(() => {
    setData((prev) => ({
      ...prev,
      currentStep: 'AGENCY_SELECTION',
    }));
  }, []);

  const resetOnboardingDraft = useCallback(() => {
    setData(INITIAL_DATA);
    setEditReturnToReview(false);
  }, []);

  const value = useMemo<DriverOnboardingContextValue>(
    () => ({
      data,
      hydrated: sessionHydrated && driverHydrated,
      serverError,
      editReturnToReview,
      currentStepNumber,
      totalSteps,
      goToStep,
      startEditFromReview,
      saveBasicDetails,
      saveDriverType,
      saveAgencySelection,
      saveDetailsAndDocuments,
      setDocumentItem,
      markSubmitted,
      applyServerRestoreSummary,
      syncFromServer,
      confirmReadiness,
      requestAgencyReapply,
      resetOnboardingDraft,
    }),
    [
      applyServerRestoreSummary,
      confirmReadiness,
      currentStepNumber,
      data,
      driverHydrated,
      editReturnToReview,
      goToStep,
      markSubmitted,
      requestAgencyReapply,
      resetOnboardingDraft,
      saveAgencySelection,
      saveBasicDetails,
      saveDetailsAndDocuments,
      saveDriverType,
      serverError,
      sessionHydrated,
      setDocumentItem,
      startEditFromReview,
      syncFromServer,
      totalSteps,
    ],
  );

  return (
    <DriverOnboardingContext.Provider value={value}>
      {children}
    </DriverOnboardingContext.Provider>
  );
}

export function useDriverOnboarding(): DriverOnboardingContextValue {
  const ctx = useContext(DriverOnboardingContext);
  if (!ctx) {
    throw new Error(
      'useDriverOnboarding must be used inside DriverOnboardingProvider.',
    );
  }
  return ctx;
}
