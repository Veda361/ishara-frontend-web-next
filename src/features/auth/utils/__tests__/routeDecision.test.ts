import { describe, expect, it } from 'vitest';
import type {
  DriverProfileDto,
  PassengerProfileDto,
  UserProfileDto,
} from '@ishaara/shared-types';
import { APP_ROUTES } from '@/config/routes';
import { resolveUserRouteDecision } from '../routeDecision';

function makeUser(overrides: Partial<UserProfileDto> = {}): UserProfileDto {
  return {
    id: 'user-1',
    name: 'Riya Sharma',
    email: 'riya@ishaara.test',
    emailVerified: true,
    phoneNumber: '+919876543210',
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

function makePassengerProfile(
  overrides: Partial<PassengerProfileDto> = {},
): PassengerProfileDto {
  return {
    id: 'pass-1',
    userId: 'user-1',
    profilePhotoObjectKey: null,
    emergencyContactName: 'Anil Sharma',
    emergencyContactPhone: '+919811122233',
    preferences: { campus: 'SRGI Jhansi', studentId: 'SRGI101' },
    isProfileCompleted: true,
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    ...overrides,
  };
}

function makeDriverProfile(
  overrides: Partial<DriverProfileDto> = {},
): DriverProfileDto {
  return {
    id: 'drv-1',
    userId: 'user-1',
    driverCategory: 'INDIVIDUAL',
    licenceReference: 'UP93-2026-0001',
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

describe('resolveUserRouteDecision — all server-authoritative states', () => {
  it('1. blocks unauthenticated user and redirects to portal login', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'unauthenticated',
      user: null,
      passengerProfile: null,
      driverProfile: null,
      targetPortal: 'PASSENGER',
    });
    expect(res.code).toBe('UNAUTHENTICATED');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.auth.login);
  });

  it('2. surfaces explicit session-expired state without misrouting to onboarding', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'expired',
      user: null,
      passengerProfile: null,
      driverProfile: null,
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('SESSION_EXPIRED');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.driver.login);
  });

  it('3. surfaces recoverable network error without losing session or resetting to onboarding', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'error',
      user: null,
      passengerProfile: null,
      driverProfile: null,
      targetPortal: 'PASSENGER',
    });
    expect(res.code).toBe('NETWORK_ERROR');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBeNull();
  });

  it('4. routes authenticated user without completed passenger profile to passenger setup', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser(),
      passengerProfile: makePassengerProfile({ isProfileCompleted: false }),
      driverProfile: null,
      targetPortal: 'PASSENGER',
    });
    expect(res.code).toBe('PASSENGER_PROFILE_INCOMPLETE');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.passenger.setupProfile);
  });

  it('5. authorizes passenger with completed profile', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser(),
      passengerProfile: makePassengerProfile({ isProfileCompleted: true }),
      driverProfile: null,
      targetPortal: 'PASSENGER',
    });
    expect(res.code).toBe('PASSENGER_READY');
    expect(res.authorized).toBe(true);
    expect(res.redirectTo).toBe(APP_ROUTES.passenger.dashboard);
  });

  it('6. detects individual driver with incomplete onboarding', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({ globalRole: 'INDIVIDUAL_DRIVER' }),
      passengerProfile: null,
      driverProfile: makeDriverProfile({ onboardingStatus: 'PROFILE_COMPLETED' }),
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('INDIVIDUAL_DRIVER_INCOMPLETE');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.driver.onboarding);
    expect(res.canPublishJourneys).toBe(false);
  });

  it('7. routes individual driver awaiting verification or rejected to status view without dashboard approval', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({ globalRole: 'INDIVIDUAL_DRIVER' }),
      passengerProfile: null,
      driverProfile: makeDriverProfile({
        onboardingStatus: 'REJECTED',
        workflowStatus: 'REJECTED',
        rejectionReason: 'Expired driving licence image',
      }),
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('INDIVIDUAL_DRIVER_AWAITING_VERIFICATION');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.driver.status);
    expect(res.reason).toContain('Expired driving licence');
  });

  it('8. authorizes approved individual driver for dashboard and publishing', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({ globalRole: 'INDIVIDUAL_DRIVER' }),
      passengerProfile: null,
      driverProfile: makeDriverProfile({
        verificationStatus: 'VERIFIED',
        workflowStatus: 'APPROVED',
        onboardingStatus: 'APPROVED',
        isPlatformApproved: true,
      }),
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('INDIVIDUAL_DRIVER_APPROVED');
    expect(res.authorized).toBe(true);
    expect(res.isApprovedDriver).toBe(true);
    expect(res.canPublishJourneys).toBe(true);
  });

  it('9. routes agency driver awaiting agency approval to agency status without publishing rights', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({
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
      passengerProfile: null,
      driverProfile: makeDriverProfile({
        driverCategory: 'AGENCY',
        onboardingStatus: 'NOT_STARTED',
        agencyAssociations: [
          {
            agencyId: 'ag-1',
            agencyName: 'Campus Travels',
            approvalStatus: 'PENDING',
            onboardingStatus: 'NOT_STARTED',
            canPublishJourneys: false,
            isActive: true,
          },
        ],
      }),
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('AGENCY_DRIVER_AWAITING_APPROVAL');
    expect(res.authorized).toBe(false);
    expect(res.redirectTo).toBe(APP_ROUTES.driver.agencyStatus);
    expect(res.canPublishJourneys).toBe(false);
  });

  it('10. authorizes approved agency driver and respects agency canPublishJourneys policy', () => {
    const res = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({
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
      passengerProfile: null,
      driverProfile: makeDriverProfile({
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
      targetPortal: 'DRIVER',
    });
    expect(res.code).toBe('AGENCY_DRIVER_APPROVED');
    expect(res.authorized).toBe(true);
    expect(res.isApprovedDriver).toBe(true);
    expect(res.canPublishJourneys).toBe(false);
  });

  it('11. exposes agency owner/manager handoff and blocks suspended/revoked memberships', () => {
    const ownerRes = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({
        agencyMemberships: [
          {
            agencyId: 'ag-1',
            agencyName: 'Campus Travels',
            role: 'AGENCY_OWNER',
            status: 'ACTIVE',
            isActive: true,
          },
        ],
      }),
      passengerProfile: null,
      driverProfile: null,
      targetPortal: 'SHARED',
      intendedRole: 'DRIVER_CONDUCTOR',
    });
    expect(ownerRes.code).toBe('AGENCY_ADMIN_HANDOFF');
    expect(ownerRes.isAgencyAdmin).toBe(true);

    const suspendedRes = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: makeUser({
        agencyMemberships: [
          {
            agencyId: 'ag-1',
            agencyName: 'Campus Travels',
            role: 'AGENCY_DRIVER',
            status: 'REVOKED',
            isActive: false,
          },
        ],
      }),
      passengerProfile: null,
      driverProfile: makeDriverProfile({
        driverCategory: 'AGENCY',
        onboardingStatus: 'SUSPENDED',
        rejectionReason: 'Membership revoked by agency owner',
      }),
      targetPortal: 'DRIVER',
    });
    expect(suspendedRes.code).toBe('DRIVER_OR_AGENCY_SUSPENDED');
    expect(suspendedRes.authorized).toBe(false);
    expect(suspendedRes.hasSuspendedMembership).toBe(true);
    expect(suspendedRes.canPublishJourneys).toBe(false);
  });

  it('12. isolates multi-profile users cleanly per requested portal', () => {
    const multiUser = makeUser({ globalRole: 'INDIVIDUAL_DRIVER' });
    const passenger = makePassengerProfile({ isProfileCompleted: true });
    const driver = makeDriverProfile({
      verificationStatus: 'VERIFIED',
      workflowStatus: 'APPROVED',
      onboardingStatus: 'APPROVED',
      isPlatformApproved: true,
    });

    const passengerDecision = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: multiUser,
      passengerProfile: passenger,
      driverProfile: driver,
      targetPortal: 'PASSENGER',
    });
    expect(passengerDecision.code).toBe('PASSENGER_READY');
    expect(passengerDecision.authorized).toBe(true);

    const driverDecision = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: multiUser,
      passengerProfile: passenger,
      driverProfile: driver,
      targetPortal: 'DRIVER',
    });
    expect(driverDecision.code).toBe('INDIVIDUAL_DRIVER_APPROVED');
    expect(driverDecision.authorized).toBe(true);
  });
});

