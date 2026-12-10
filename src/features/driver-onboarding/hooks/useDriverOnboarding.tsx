'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { APP_ROUTES, type AppRoutePath } from '@/config/routes';
import {
  createInitialOnboardingData,
  DRIVER_ONBOARDING_STORAGE_KEY,
  STEP_ORDER_AGENCY,
  STEP_ORDER_INDIVIDUAL,
} from '@/features/driver-onboarding/constants';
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
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { normalizeIndianPhoneDigits } from '@/features/auth/schemas/authSchemas';

interface DriverOnboardingContextValue {
  data: DriverOnboardingData;
  hydrated: boolean;
  editReturnToReview: boolean;
  stepOrder: readonly DriverOnboardingStep[];
  currentStepNumber: number;
  totalSteps: number;
  goToStep: (step: DriverOnboardingStep, options?: { fromReview?: boolean }) => void;
  saveBasicDetails: (details: DriverBasicDetails) => void;
  saveDriverType: (driverType: DriverType) => void;
  saveDetailsAndDocuments: (payload: {
    drivingDetails: DriverExperienceAndLicense;
    emergencyContact: DriverEmergencyContact;
    individualVehicleDetails?: IndividualVehicleDetails;
  }) => void;
  setDocumentItem: (kind: DriverDocumentKind, item: UploadedDocumentItem | null) => void;
  saveAgencySelection: (agency: AgencySelectionData) => void;
  requestAgencyReapply: () => void;
  markSubmitted: (payload: {
    applicationStatus: DriverVerificationStatus;
    agencyMembershipStatus: AgencyMembershipStatus;
    submittedAt: string;
    estimatedReviewTime: string | null;
  }) => void;
  setQaVerificationStatus: (
    status: DriverVerificationStatus,
    rejectionReason?: string | null,
  ) => void;
  setQaAgencyMembershipStatus: (
    status: AgencyMembershipStatus,
    rejectionReason?: string | null,
  ) => void;
  confirmReadiness: () => void;
  resetOnboardingDraft: () => void;
}

const DriverOnboardingContext =
  createContext<DriverOnboardingContextValue | null>(null);

/**
 * Strips sensitive document preview blobs and secrets before persisting draft fields to localStorage.
 */
function sanitizeForLocalStorage(data: DriverOnboardingData): DriverOnboardingData {
  const sanitizedDocs: DriverOnboardingData['documents'] = {
    DRIVING_LICENSE: data.documents.DRIVING_LICENSE
      ? {
          ...data.documents.DRIVING_LICENSE,
          previewUrl: null,
          needsReattach: true,
        }
      : null,
    DRIVER_PHOTO: data.documents.DRIVER_PHOTO
      ? {
          ...data.documents.DRIVER_PHOTO,
          previewUrl: null,
          needsReattach: true,
        }
      : null,
    IDENTITY_DOC: data.documents.IDENTITY_DOC
      ? {
          ...data.documents.IDENTITY_DOC,
          previewUrl: null,
          needsReattach: true,
        }
      : null,
  };

  return {
    ...data,
    documents: sanitizedDocs,
  };
}

export function canAccessDriverReadiness(data: DriverOnboardingData): boolean {
  if (data.applicationStatus !== 'APPROVED') return false;
  if (data.driverType === 'INDIVIDUAL') return true;
  if (data.driverType === 'AGENCY') {
    return data.agencyMembershipStatus === 'APPROVED';
  }
  return false;
}

export function canAccessDriverDashboard(data: DriverOnboardingData): boolean {
  return canAccessDriverReadiness(data) && data.readinessConfirmed;
}

export function getDriverResumeDestination(
  data: DriverOnboardingData,
): AppRoutePath {
  if (data.applicationStatus === 'DRAFT') {
    return APP_ROUTES.driver.onboarding;
  }

  if (data.applicationStatus !== 'APPROVED') {
    return APP_ROUTES.driver.status;
  }

  if (
    data.driverType === 'AGENCY' &&
    data.agencyMembershipStatus !== 'APPROVED'
  ) {
    return APP_ROUTES.driver.agencyStatus;
  }

  if (!data.readinessConfirmed) {
    return APP_ROUTES.driver.readiness;
  }

  return APP_ROUTES.driver.dashboard;
}

export function DriverOnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { state: authState, hydrated: authHydrated } = useAuthSession();
  const [data, setData] = useState<DriverOnboardingData>(
    createInitialOnboardingData,
  );
  const [hydrated, setHydrated] = useState(false);
  const [editReturnToReview, setEditReturnToReview] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRIVER_ONBOARDING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DriverOnboardingData>;
        if (parsed && typeof parsed === 'object') {
          const base = createInitialOnboardingData();
          setData({
            ...base,
            ...parsed,
            basicDetails: { ...base.basicDetails, ...parsed.basicDetails },
            drivingDetails: { ...base.drivingDetails, ...parsed.drivingDetails },
            emergencyContact: {
              ...base.emergencyContact,
              ...parsed.emergencyContact,
            },
            individualVehicleDetails: {
              ...base.individualVehicleDetails,
              ...parsed.individualVehicleDetails,
            },
            documents: {
              ...base.documents,
              ...parsed.documents,
            },
          });
        }
      }
    } catch {
      // Ignore malformed draft storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Seed name/phone from shared auth session when empty
  useEffect(() => {
    if (!hydrated || !authHydrated) return;

    setData((prev) => {
      const nextName =
        prev.basicDetails.fullName || authState.profile?.fullName || '';
      const rawPhone =
        prev.basicDetails.mobileNumber ||
        authState.verifiedPhoneNumber ||
        authState.profile?.phoneNumber ||
        '';
      const nextPhone = normalizeIndianPhoneDigits(rawPhone);
      const nextEmergency =
        prev.emergencyContact.phoneNumber ||
        (authState.profile?.emergencyContact
          ? normalizeIndianPhoneDigits(authState.profile.emergencyContact)
          : '');

      if (
        nextName === prev.basicDetails.fullName &&
        nextPhone === prev.basicDetails.mobileNumber &&
        nextEmergency === prev.emergencyContact.phoneNumber
      ) {
        return prev;
      }

      return {
        ...prev,
        basicDetails: {
          ...prev.basicDetails,
          fullName: nextName,
          mobileNumber: nextPhone,
        },
        emergencyContact: {
          ...prev.emergencyContact,
          phoneNumber: nextEmergency,
        },
      };
    });
  }, [
    hydrated,
    authHydrated,
    authState.profile,
    authState.verifiedPhoneNumber,
  ]);

  const updateAndPersist = useCallback(
    (updater: (prev: DriverOnboardingData) => DriverOnboardingData) => {
      setData((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(
            DRIVER_ONBOARDING_STORAGE_KEY,
            JSON.stringify(sanitizeForLocalStorage(next)),
          );
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    },
    [],
  );

  const stepOrder = useMemo<readonly DriverOnboardingStep[]>(() => {
    return data.driverType === 'INDIVIDUAL'
      ? STEP_ORDER_INDIVIDUAL
      : STEP_ORDER_AGENCY;
  }, [data.driverType]);

  const currentStepNumber = useMemo(() => {
    const idx = stepOrder.indexOf(data.currentStep);
    return idx >= 0 ? idx + 1 : 1;
  }, [stepOrder, data.currentStep]);

  const goToStep = useCallback(
    (step: DriverOnboardingStep, options?: { fromReview?: boolean }) => {
      if (options?.fromReview !== undefined) {
        setEditReturnToReview(options.fromReview);
      } else if (step === 'REVIEW') {
        setEditReturnToReview(false);
      }
      updateAndPersist((prev) => ({
        ...prev,
        currentStep: step,
      }));
    },
    [updateAndPersist],
  );

  const saveBasicDetails = useCallback(
    (details: DriverBasicDetails) => {
      const shouldReturn = editReturnToReview;
      setEditReturnToReview(false);
      updateAndPersist((prev) => ({
        ...prev,
        basicDetails: details,
        completedSteps: Array.from(
          new Set<DriverOnboardingStep>([...prev.completedSteps, 'BASIC_DETAILS']),
        ),
        currentStep: shouldReturn ? 'REVIEW' : 'DRIVER_TYPE',
      }));
    },
    [editReturnToReview, updateAndPersist],
  );

  const saveDriverType = useCallback(
    (driverType: DriverType) => {
      const shouldReturn = editReturnToReview;
      setEditReturnToReview(false);
      updateAndPersist((prev) => {
        const changedType = prev.driverType !== null && prev.driverType !== driverType;
        // If changing from INDIVIDUAL -> AGENCY while returning from Review, require agency selection before Review
        const nextStep: DriverOnboardingStep =
          shouldReturn &&
          (!changedType || driverType === 'INDIVIDUAL' || prev.agencySelection !== null)
            ? 'REVIEW'
            : 'DETAILS_DOCUMENTS';

        return {
          ...prev,
          driverType,
          agencyMembershipStatus:
            driverType === 'INDIVIDUAL' ? 'NOT_JOINED' : prev.agencyMembershipStatus,
          completedSteps: Array.from(
            new Set<DriverOnboardingStep>([...prev.completedSteps, 'DRIVER_TYPE']),
          ),
          currentStep: nextStep,
        };
      });
    },
    [editReturnToReview, updateAndPersist],
  );

  const saveDetailsAndDocuments = useCallback(
    (payload: {
      drivingDetails: DriverExperienceAndLicense;
      emergencyContact: DriverEmergencyContact;
      individualVehicleDetails?: IndividualVehicleDetails;
    }) => {
      const shouldReturn = editReturnToReview;
      setEditReturnToReview(false);
      updateAndPersist((prev) => {
        const nextStep: DriverOnboardingStep = shouldReturn
          ? 'REVIEW'
          : prev.driverType === 'AGENCY'
            ? 'AGENCY_SELECTION'
            : 'REVIEW';

        return {
          ...prev,
          drivingDetails: payload.drivingDetails,
          emergencyContact: payload.emergencyContact,
          individualVehicleDetails:
            payload.individualVehicleDetails ?? prev.individualVehicleDetails,
          completedSteps: Array.from(
            new Set<DriverOnboardingStep>([
              ...prev.completedSteps,
              'DETAILS_DOCUMENTS',
            ]),
          ),
          currentStep: nextStep,
        };
      });
    },
    [editReturnToReview, updateAndPersist],
  );

  const setDocumentItem = useCallback(
    (kind: DriverDocumentKind, item: UploadedDocumentItem | null) => {
      updateAndPersist((prev) => ({
        ...prev,
        documents: {
          ...prev.documents,
          [kind]: item,
        },
      }));
    },
    [updateAndPersist],
  );

  const saveAgencySelection = useCallback(
    (agency: AgencySelectionData) => {
      setEditReturnToReview(false);
      updateAndPersist((prev) => ({
        ...prev,
        agencySelection: {
          ...agency,
          requestedAt: agency.requestedAt ?? new Date().toISOString(),
        },
        completedSteps: Array.from(
          new Set<DriverOnboardingStep>([
            ...prev.completedSteps,
            'AGENCY_SELECTION',
          ]),
        ),
        currentStep: 'REVIEW',
      }));
    },
    [updateAndPersist],
  );

  const requestAgencyReapply = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      agencyMembershipStatus: 'NOT_JOINED',
      applicationStatus:
        prev.applicationStatus === 'DRAFT' ? 'DRAFT' : prev.applicationStatus,
      currentStep: 'AGENCY_SELECTION',
    }));
  }, [updateAndPersist]);

  const markSubmitted = useCallback(
    (payload: {
      applicationStatus: DriverVerificationStatus;
      agencyMembershipStatus: AgencyMembershipStatus;
      submittedAt: string;
      estimatedReviewTime: string | null;
    }) => {
      updateAndPersist((prev) => ({
        ...prev,
        applicationStatus: payload.applicationStatus,
        agencyMembershipStatus: payload.agencyMembershipStatus,
        submittedAt: payload.submittedAt,
        estimatedReviewTime: payload.estimatedReviewTime,
        verificationRejectionReason: null,
        completedSteps: Array.from(
          new Set<DriverOnboardingStep>([...prev.completedSteps, 'REVIEW']),
        ),
      }));
    },
    [updateAndPersist],
  );

  const setQaVerificationStatus = useCallback(
    (status: DriverVerificationStatus, rejectionReason?: string | null) => {
      updateAndPersist((prev) => ({
        ...prev,
        applicationStatus: status,
        verificationRejectionReason:
          status === 'REJECTED' || status === 'ACTION_REQUIRED'
            ? rejectionReason ??
              'Driving licence scan appeared blurry. Please re-upload a clear copy.'
            : null,
        readinessConfirmed:
          status === 'APPROVED' ? prev.readinessConfirmed : false,
      }));
    },
    [updateAndPersist],
  );

  const setQaAgencyMembershipStatus = useCallback(
    (status: AgencyMembershipStatus, rejectionReason?: string | null) => {
      updateAndPersist((prev) => ({
        ...prev,
        agencyMembershipStatus: status,
        agencySelection: prev.agencySelection
          ? {
              ...prev.agencySelection,
              approvedAt:
                status === 'APPROVED' ? new Date().toISOString() : undefined,
              assignedVehicleLabel:
                status === 'APPROVED' ? 'Bus · UP93 AB 1234 (Demo)' : undefined,
              assignedRouteLabel:
                status === 'APPROVED'
                  ? 'Jhansi Gate ↔ SRGI Campus (Demo)'
                  : undefined,
              rejectionReason:
                status === 'REJECTED'
                  ? rejectionReason ??
                    'Agency fleet roster is currently full for this shift.'
                  : undefined,
            }
          : null,
        readinessConfirmed:
          status === 'APPROVED' ? prev.readinessConfirmed : false,
      }));
    },
    [updateAndPersist],
  );

  const confirmReadiness = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      readinessConfirmed: true,
    }));
  }, [updateAndPersist]);

  const resetOnboardingDraft = useCallback(() => {
    setEditReturnToReview(false);
    const fresh = createInitialOnboardingData();
    setData(fresh);
    try {
      window.localStorage.removeItem(DRIVER_ONBOARDING_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<DriverOnboardingContextValue>(
    () => ({
      data,
      hydrated,
      editReturnToReview,
      stepOrder,
      currentStepNumber,
      totalSteps: stepOrder.length,
      goToStep,
      saveBasicDetails,
      saveDriverType,
      saveDetailsAndDocuments,
      setDocumentItem,
      saveAgencySelection,
      requestAgencyReapply,
      markSubmitted,
      setQaVerificationStatus,
      setQaAgencyMembershipStatus,
      confirmReadiness,
      resetOnboardingDraft,
    }),
    [
      data,
      hydrated,
      editReturnToReview,
      stepOrder,
      currentStepNumber,
      goToStep,
      saveBasicDetails,
      saveDriverType,
      saveDetailsAndDocuments,
      setDocumentItem,
      saveAgencySelection,
      requestAgencyReapply,
      markSubmitted,
      setQaVerificationStatus,
      setQaAgencyMembershipStatus,
      confirmReadiness,
      resetOnboardingDraft,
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

