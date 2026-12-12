import type {
  DriverProfileDto,
  PassengerProfileDto,
  UserProfileDto,
} from '@ishaara/shared-types';
import { APP_ROUTES } from '@/config/routes';

export type AuthSessionStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'expired'
  | 'error';

export type TargetPortal = 'PASSENGER' | 'DRIVER' | 'SHARED';

export type RouteDecisionCode =
  | 'LOADING'
  | 'NETWORK_ERROR'
  | 'UNAUTHENTICATED'
  | 'SESSION_EXPIRED'
  | 'ACCOUNT_RESTRICTED'
  | 'DRIVER_OR_AGENCY_SUSPENDED'
  | 'PASSENGER_PROFILE_INCOMPLETE'
  | 'PASSENGER_READY'
  | 'INDIVIDUAL_DRIVER_INCOMPLETE'
  | 'INDIVIDUAL_DRIVER_AWAITING_VERIFICATION'
  | 'INDIVIDUAL_DRIVER_APPROVED'
  | 'AGENCY_DRIVER_AWAITING_APPROVAL'
  | 'AGENCY_DRIVER_APPROVED'
  | 'AGENCY_ADMIN_HANDOFF';

export interface RouteDecisionInput {
  sessionStatus: AuthSessionStatus;
  user: UserProfileDto | null;
  passengerProfile: PassengerProfileDto | null;
  driverProfile: DriverProfileDto | null;
  targetPortal: TargetPortal;
  intendedRole?: 'PASSENGER' | 'DRIVER_CONDUCTOR';
  allowIncompleteProfile?: boolean;
  allowUnapprovedDriver?: boolean;
}

export interface RouteDecisionResult {
  code: RouteDecisionCode;
  authorized: boolean;
  redirectTo: string | null;
  canPublishJourneys: boolean;
  isApprovedDriver: boolean;
  isAgencyAdmin: boolean;
  hasSuspendedMembership: boolean;
  reason: string;
}

export function isApprovedIndividualDriver(driver: DriverProfileDto | null): boolean {
  if (!driver || driver.driverCategory !== 'INDIVIDUAL') {
    return false;
  }
  return (
    driver.isPlatformApproved &&
    driver.workflowStatus === 'APPROVED' &&
    driver.onboardingStatus !== 'SUSPENDED'
  );
}

export function getActiveApprovedAgencyAssociation(driver: DriverProfileDto | null) {
  if (!driver) return null;
  return (
    driver.agencyAssociations.find(
      (assoc) =>
        assoc.isActive &&
        assoc.approvalStatus === 'VERIFIED' &&
        assoc.onboardingStatus === 'APPROVED',
    ) ?? null
  );
}

export function sanitizeInternalNextPath(rawPath: string | null | undefined): string | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null;
  }
  return trimmed;
}

export function resolveUserRouteDecision(input: RouteDecisionInput): RouteDecisionResult {
  const {
    sessionStatus,
    user,
    passengerProfile,
    driverProfile,
    targetPortal,
    intendedRole,
    allowIncompleteProfile = false,
    allowUnapprovedDriver = false,
  } = input;

  if (sessionStatus === 'loading') {
    return {
      code: 'LOADING',
      authorized: false,
      redirectTo: null,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin: false,
      hasSuspendedMembership: false,
      reason: 'Verifying your ISHAARA session with the server.',
    };
  }

  if (sessionStatus === 'error') {
    return {
      code: 'NETWORK_ERROR',
      authorized: false,
      redirectTo: null,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin: false,
      hasSuspendedMembership: false,
      reason: 'Unable to reach ISHAARA servers to verify your session.',
    };
  }

  if (sessionStatus === 'expired') {
    return {
      code: 'SESSION_EXPIRED',
      authorized: false,
      redirectTo:
        targetPortal === 'DRIVER' ? APP_ROUTES.driver.login : APP_ROUTES.auth.login,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin: false,
      hasSuspendedMembership: false,
      reason: 'Your session has expired. Please sign in again.',
    };
  }

  if (sessionStatus === 'unauthenticated' || !user) {
    return {
      code: 'UNAUTHENTICATED',
      authorized: false,
      redirectTo:
        targetPortal === 'DRIVER' ? APP_ROUTES.driver.login : APP_ROUTES.auth.login,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin: false,
      hasSuspendedMembership: false,
      reason: 'Authentication is required to access this workspace.',
    };
  }

  const isAgencyAdmin = user.agencyMemberships.some(
    (m) =>
      m.status === 'ACTIVE' &&
      m.isActive !== false &&
      (m.role === 'AGENCY_OWNER' || m.role === 'AGENCY_MANAGER'),
  );

  const hasSuspendedOrRevokedMembership = user.agencyMemberships.some(
    (m) => m.status === 'SUSPENDED' || m.status === 'REVOKED' || m.isActive === false,
  );
  const hasActiveDriverMembership = user.agencyMemberships.some(
    (m) => m.status === 'ACTIVE' && m.isActive !== false && m.role === 'AGENCY_DRIVER',
  );

  if (user.accountStatus !== 'ACTIVE') {
    return {
      code: 'ACCOUNT_RESTRICTED',
      authorized: false,
      redirectTo: null,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin,
      hasSuspendedMembership: hasSuspendedOrRevokedMembership,
      reason: `Account status is ${user.accountStatus}. Contact ISHAARA support for assistance.`,
    };
  }

  const individualApproved = isApprovedIndividualDriver(driverProfile);
  const approvedAgencyAssoc = getActiveApprovedAgencyAssociation(driverProfile);
  const isDriverSuspended =
    driverProfile?.onboardingStatus === 'SUSPENDED' ||
    driverProfile?.workflowStatus === 'SUSPENDED' ||
    driverProfile?.verificationStatus === 'SUSPENDED' ||
    (!approvedAgencyAssoc &&
      !hasActiveDriverMembership &&
      hasSuspendedOrRevokedMembership &&
      (driverProfile?.driverCategory === 'AGENCY' || (!driverProfile && !isAgencyAdmin))) ||
    (driverProfile?.driverCategory === 'AGENCY' &&
      !approvedAgencyAssoc &&
      !hasActiveDriverMembership &&
      driverProfile.agencyAssociations.some((a) => !a.isActive || a.approvalStatus === 'SUSPENDED'));

  // Resolve DRIVER portal rules (also applies on SHARED when user holds driver identity / intent)
  const shouldEvaluateDriver =
    targetPortal === 'DRIVER' ||
    (targetPortal === 'SHARED' &&
      (Boolean(driverProfile) ||
        user.globalRole === 'INDIVIDUAL_DRIVER' ||
        intendedRole === 'DRIVER_CONDUCTOR'));

  if (shouldEvaluateDriver) {
    if (isDriverSuspended) {
      return {
        code: 'DRIVER_OR_AGENCY_SUSPENDED',
        authorized: allowUnapprovedDriver,
        redirectTo:
          driverProfile?.driverCategory === 'AGENCY'
            ? APP_ROUTES.driver.agencyStatus
            : APP_ROUTES.driver.status,
        canPublishJourneys: false,
        isApprovedDriver: false,
        isAgencyAdmin,
        hasSuspendedMembership: true,
        reason:
          driverProfile?.rejectionReason ??
          'Driver privileges or agency membership have been suspended or revoked.',
      };
    }

    if (individualApproved) {
      return {
        code: 'INDIVIDUAL_DRIVER_APPROVED',
        authorized: true,
        redirectTo: APP_ROUTES.driver.dashboard,
        canPublishJourneys: true,
        isApprovedDriver: true,
        isAgencyAdmin,
        hasSuspendedMembership: hasSuspendedOrRevokedMembership,
        reason: 'Individual driver verification is approved.',
      };
    }

    if (approvedAgencyAssoc && hasActiveDriverMembership) {
      return {
        code: 'AGENCY_DRIVER_APPROVED',
        authorized: true,
        redirectTo: APP_ROUTES.driver.dashboard,
        canPublishJourneys: approvedAgencyAssoc.canPublishJourneys,
        isApprovedDriver: true,
        isAgencyAdmin,
        hasSuspendedMembership: hasSuspendedOrRevokedMembership,
        reason: approvedAgencyAssoc.canPublishJourneys
          ? 'Agency driver membership and publishing permissions are active.'
          : 'Agency driver membership is approved; publishing awaits agency authorization and vehicle assignment.',
      };
    }

    if (driverProfile?.driverCategory === 'AGENCY' || hasActiveDriverMembership) {
      return {
        code: 'AGENCY_DRIVER_AWAITING_APPROVAL',
        authorized: allowUnapprovedDriver,
        redirectTo: APP_ROUTES.driver.agencyStatus,
        canPublishJourneys: false,
        isApprovedDriver: false,
        isAgencyAdmin,
        hasSuspendedMembership: hasSuspendedOrRevokedMembership,
        reason: 'Your agency association or driver verification is still awaiting agency approval.',
      };
    }

    if (driverProfile && driverProfile.driverCategory === 'INDIVIDUAL') {
      const awaitingReview =
        driverProfile.onboardingStatus === 'DOCUMENTS_SUBMITTED' ||
        driverProfile.onboardingStatus === 'UNDER_REVIEW' ||
        driverProfile.workflowStatus === 'PENDING_REVIEW' ||
        driverProfile.workflowStatus === 'UNDER_REVIEW' ||
        driverProfile.workflowStatus === 'REJECTED' ||
        driverProfile.workflowStatus === 'RESUBMISSION_REQUIRED';

      if (awaitingReview) {
        return {
          code: 'INDIVIDUAL_DRIVER_AWAITING_VERIFICATION',
          authorized: allowUnapprovedDriver,
          redirectTo: APP_ROUTES.driver.status,
          canPublishJourneys: false,
          isApprovedDriver: false,
          isAgencyAdmin,
          hasSuspendedMembership: hasSuspendedOrRevokedMembership,
          reason:
            driverProfile.rejectionReason ??
            'Your driver onboarding verification is pending platform review.',
        };
      }

      return {
        code: 'INDIVIDUAL_DRIVER_INCOMPLETE',
        authorized: allowUnapprovedDriver,
        redirectTo: APP_ROUTES.driver.onboarding,
        canPublishJourneys: false,
        isApprovedDriver: false,
        isAgencyAdmin,
        hasSuspendedMembership: hasSuspendedOrRevokedMembership,
        reason: 'Complete your driver onboarding details to submit for review.',
      };
    }

    if (isAgencyAdmin && targetPortal === 'SHARED') {
      return {
        code: 'AGENCY_ADMIN_HANDOFF',
        authorized: true,
        redirectTo: APP_ROUTES.driver.onboarding,
        canPublishJourneys: false,
        isApprovedDriver: false,
        isAgencyAdmin: true,
        hasSuspendedMembership: hasSuspendedOrRevokedMembership,
        reason: 'Agency owner or manager membership detected.',
      };
    }

    return {
      code: 'INDIVIDUAL_DRIVER_INCOMPLETE',
      authorized: allowUnapprovedDriver,
      redirectTo: APP_ROUTES.driver.onboarding,
      canPublishJourneys: false,
      isApprovedDriver: false,
      isAgencyAdmin,
      hasSuspendedMembership: hasSuspendedOrRevokedMembership,
      reason: 'Driver profile has not been initialized yet.',
    };
  }

  // Evaluate PASSENGER / SHARED fallback rules
  if (passengerProfile?.isProfileCompleted) {
    return {
      code: 'PASSENGER_READY',
      authorized: true,
      redirectTo: APP_ROUTES.passenger.dashboard,
      canPublishJourneys: false,
      isApprovedDriver: individualApproved || Boolean(approvedAgencyAssoc && hasActiveDriverMembership),
      isAgencyAdmin,
      hasSuspendedMembership: hasSuspendedOrRevokedMembership,
      reason: 'Passenger profile is completed.',
    };
  }

  return {
    code: 'PASSENGER_PROFILE_INCOMPLETE',
    authorized: allowIncompleteProfile,
    redirectTo: APP_ROUTES.passenger.setupProfile,
    canPublishJourneys: false,
    isApprovedDriver: individualApproved || Boolean(approvedAgencyAssoc && hasActiveDriverMembership),
    isAgencyAdmin,
    hasSuspendedMembership: hasSuspendedOrRevokedMembership,
    reason: 'Complete your passenger profile and emergency contact to continue.',
  };
}
