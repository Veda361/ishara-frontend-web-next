import { IshaaraApiError } from '@ishaara/api-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_CONFIG } from '@/config/app';
import { betterAuthService } from '../authService';
import { webApiClient } from '@/lib/api-client';

describe('ishara-web-next Better Auth foundation & security', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses better-auth mode by default instead of mock-development', () => {
    expect(APP_CONFIG.authMode).toBe('better-auth');
    expect(betterAuthService.isMockAdapter).toBe(false);
  });

  it('disallows passwordless mock email sign-in bypass', async () => {
    const res = await betterAuthService.startEmailSignIn('driver@example.com');
    expect(res.ok).toBe(false);
    expect(res.isMock).toBe(false);
  });

  it('never sends client-controlled globalRole during profile submission and persists campus preferences', async () => {
    const patchSpy = vi
      .spyOn(webApiClient.users, 'updateMe')
      .mockResolvedValueOnce({ phoneNumberVerified: true } as never);
    const passengerSpy = vi
      .spyOn(webApiClient.passengers, 'updateMe')
      .mockResolvedValueOnce({ isProfileCompleted: true } as never);

    const result = await betterAuthService.submitProfileSetup({
      fullName: 'Aarav Sharma',
      phoneNumber: '+91 98765 43210',
      role: 'PASSENGER',
      campus: 'SRGI Campus',
      studentId: 'SRGI2025',
      emergencyContactName: 'Rajesh Sharma',
      emergencyContact: '+91 91234 56789',
    });

    expect(result.ok).toBe(true);
    expect(patchSpy).toHaveBeenCalledWith({ name: 'Aarav Sharma' });
    expect(passengerSpy).toHaveBeenCalledWith({
      emergencyContactName: 'Rajesh Sharma',
      emergencyContactPhone: '+919123456789',
      preferences: {
        campus: 'SRGI Campus',
        studentId: 'SRGI2025',
      },
    });
  });

  it('distinguishes unauthenticated, expired (401), network error, and 404 driver-absent sessions', async () => {
    vi.spyOn(webApiClient.auth, 'getSession').mockResolvedValueOnce(null);
    const unauth = await betterAuthService.getServerSessionResult();
    expect(unauth.status).toBe('unauthenticated');
    expect(unauth.snapshot).toBeNull();

    vi.spyOn(webApiClient.auth, 'getSession').mockRejectedValueOnce(
      new IshaaraApiError({
        message: 'Session expired',
        status: 401,
        code: 'UNAUTHORIZED',
      }),
    );
    const expired = await betterAuthService.getServerSessionResult();
    expect(expired.status).toBe('expired');

    vi.spyOn(webApiClient.auth, 'getSession').mockRejectedValueOnce(new Error('Network down'));
    const errored = await betterAuthService.getServerSessionResult();
    expect(errored.status).toBe('error');

    vi.spyOn(webApiClient.auth, 'getSession').mockResolvedValueOnce({
      user: { id: 'u1', email: 'u@ishaara.test', emailVerified: true, name: 'Aarav' },
      session: { id: 's1', userId: 'u1', expiresAt: '2026-12-20T00:00:00.000Z' },
    });
    vi.spyOn(webApiClient.users, 'getMe').mockResolvedValueOnce({
      id: 'u1',
      name: 'Aarav Sharma',
      email: 'u@ishaara.test',
      emailVerified: true,
      phoneNumber: '+919876543210',
      phoneNumberVerified: true,
      globalRole: 'PASSENGER',
      accountStatus: 'ACTIVE',
      image: null,
      createdAt: '2026-12-12T00:00:00.000Z',
      updatedAt: '2026-12-12T00:00:00.000Z',
      agencyMemberships: [],
    });
    vi.spyOn(webApiClient.passengers, 'getMe').mockResolvedValueOnce({
      id: 'p1',
      userId: 'u1',
      profilePhotoObjectKey: null,
      emergencyContactName: 'Rajesh',
      emergencyContactPhone: '+919123456789',
      preferences: { campus: 'SRGI Campus', studentId: 'STU1' },
      isProfileCompleted: true,
      createdAt: '2026-12-12T00:00:00.000Z',
      updatedAt: '2026-12-12T00:00:00.000Z',
    });
    vi.spyOn(webApiClient.drivers, 'getMe').mockRejectedValueOnce(
      new IshaaraApiError({
        message: 'Driver profile has not been initialized',
        status: 404,
        code: 'DRIVER_NOT_FOUND',
      }),
    );

    const authenticated = await betterAuthService.getServerSessionResult();
    expect(authenticated.status).toBe('authenticated');
    expect(authenticated.snapshot?.driverProfile).toBeNull();
    expect(authenticated.snapshot?.passengerProfile?.isProfileCompleted).toBe(true);
    expect(authenticated.snapshot?.profileComplete).toBe(true);
  });
});

