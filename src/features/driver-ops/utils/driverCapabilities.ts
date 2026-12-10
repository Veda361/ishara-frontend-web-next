import type { DriverOnboardingData } from '@/features/driver-onboarding/types';
import type { DriverCapabilities, PassengerRequest } from '../types';

/**
 * Central capability selector enforcing Individual vs Agency permissions
 * and preventing unapproved or pending drivers from operating unauthorized actions.
 */
export function getDriverCapabilities(
  driverData: DriverOnboardingData,
): DriverCapabilities {
  const effectiveDriverType = driverData.driverType ?? 'INDIVIDUAL';
  const isAgency = effectiveDriverType === 'AGENCY';
  const hasSelectedType = driverData.driverType !== null;
  const isDriverApproved = driverData.applicationStatus === 'APPROVED';
  const hasAgencySelection = Boolean(driverData.agencySelection);
  const isAgencyApproved =
    isAgency &&
    hasAgencySelection &&
    driverData.agencyMembershipStatus === 'APPROVED';

  const isAuthorizedToOperate = hasSelectedType
    ? isAgency
      ? isDriverApproved && isAgencyApproved
      : isDriverApproved
    : false;

  let restrictionReason: string | null = null;
  if (!hasSelectedType) {
    restrictionReason =
      'Select your driver operating mode (Individual or Agency) and complete verification first.';
  } else if (!isDriverApproved) {
    restrictionReason = `Driver verification is currently ${driverData.applicationStatus}. Complete verification approval before accepting rides or viewing active payouts.`;
  } else if (isAgency && !isAgencyApproved) {
    restrictionReason =
      driverData.agencyMembershipStatus === 'PENDING'
        ? 'Your agency membership is still pending approval. Agency requests and settlements remain locked until the agency approves your request.'
        : driverData.agencyMembershipStatus === 'REJECTED'
          ? 'Your agency membership was rejected. Update your agency selection before performing agency trips.'
          : 'Select and receive approval from a registered transport agency to enable agency operations.';
  }

  return {
    driverType: effectiveDriverType,
    applicationStatus: driverData.applicationStatus,
    agencyMembershipStatus: driverData.agencyMembershipStatus,
    isDriverApproved,
    isAgencyApproved,
    isAuthorizedToOperate,
    canAcceptIndividualRequests:
      hasSelectedType && !isAgency && isDriverApproved,
    canAcceptAgencyRequests:
      hasSelectedType && isAgency && isDriverApproved && isAgencyApproved,
    canManagePersonalVehicle: !isAgency,
    canViewAssignedVehicle: isAgency && hasAgencySelection,
    canViewPersonalEarnings:
      hasSelectedType && !isAgency && isDriverApproved,
    canViewAgencySettlements:
      hasSelectedType && isAgency && isDriverApproved && isAgencyApproved,
    canViewAgencyAnnouncements: isAgency && hasAgencySelection,
    canManagePersonalDocuments: true,
    canViewAgencyContact: isAgency && hasAgencySelection,
    restrictionReason,
  };
}

/**
 * Checks whether a given passenger request can be accepted by this driver profile.
 */
export function canAcceptPassengerRequest(
  request: PassengerRequest,
  driverData: DriverOnboardingData,
): { allowed: boolean; reason?: string } {
  const caps = getDriverCapabilities(driverData);

  if (!caps.isAuthorizedToOperate) {
    return {
      allowed: false,
      reason:
        caps.restrictionReason ??
        'Your driver account is not authorized to accept passenger requests.',
    };
  }

  if (request.status === 'ACCEPTED') {
    return { allowed: false, reason: 'This request has already been accepted.' };
  }

  if (request.status === 'DECLINED') {
    return { allowed: false, reason: 'This request was already declined.' };
  }

  if (caps.driverType === 'INDIVIDUAL') {
    if (request.eligibleDriverType === 'AGENCY') {
      return {
        allowed: false,
        reason: 'This booking is restricted to an assigned transport agency shuttle.',
      };
    }
    return caps.canAcceptIndividualRequests
      ? { allowed: true }
      : { allowed: false, reason: 'Individual verification approval required.' };
  }

  // AGENCY driver
  if (request.eligibleDriverType === 'INDIVIDUAL') {
    return {
      allowed: false,
      reason:
        'Individual-only requests cannot be accepted under Agency Driver mode.',
    };
  }

  if (
    request.agencyIdRequired &&
    driverData.agencySelection?.agencyId &&
    request.agencyIdRequired !== driverData.agencySelection.agencyId
  ) {
    return {
      allowed: false,
      reason:
        'This request belongs to another transport agency route outside your assignment.',
    };
  }

  return caps.canAcceptAgencyRequests
    ? { allowed: true }
    : {
        allowed: false,
        reason: 'Approved agency membership is required to accept agency requests.',
      };
}
