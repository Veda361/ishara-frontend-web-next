import { IshaaraApiError } from '@ishaara/api-client';
import type {
  DriverProfileDto,
  PassengerProfileDto,
  UserProfileDto,
} from '@ishaara/shared-types';
import type { AccountRole, OtpChallenge, UserProfileData } from '@/types/auth';
import type { AuthSessionStatus } from '@/features/auth/utils/routeDecision';
import { OTP_RESEND_SECONDS } from '@/lib/constants';
import { webApiClient } from '@/lib/api-client';
import {
  formatIndianPhoneDisplay,
  maskIndianPhoneNumber,
  normalizeIndianPhoneDigits,
} from '@/features/auth/schemas/authSchemas';

export interface AuthServiceResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
  isMock: boolean;
}

export interface GoogleLoginResult {
  redirectUrl?: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  suggestedPhoneDigits: string;
  requiresPhoneVerification: boolean;
  profileComplete: boolean;
  existingProfile?: UserProfileData;
}

export interface EmailLoginResult {
  email: string;
  requiresOtpVerification: boolean;
  suggestedPhoneDigits: string;
}

export interface ServerSessionSnapshot {
  user: UserProfileDto;
  passengerProfile: PassengerProfileDto | null;
  driverProfile: DriverProfileDto | null;
  role: AccountRole;
  profileComplete: boolean;
  verifiedPhoneNumber: string | null;
  profileData: UserProfileData;
}

export interface ServerSessionResult {
  status: Exclude<AuthSessionStatus, 'loading'>;
  snapshot: ServerSessionSnapshot | null;
  error?: string;
}

export interface AuthService {
  readonly isMockAdapter: boolean;
  getServerSessionResult(signal?: AbortSignal): Promise<ServerSessionResult>;
  getServerSession(signal?: AbortSignal): Promise<ServerSessionSnapshot | null>;
  signOut(): Promise<void>;
  startGoogleSignIn(
    intendedRole: AccountRole,
    nextPath?: string | null,
  ): Promise<AuthServiceResponse<GoogleLoginResult>>;
  startEmailSignIn(email: string): Promise<AuthServiceResponse<EmailLoginResult>>;
  requestPhoneOtp(phoneDigits: string): Promise<AuthServiceResponse<OtpChallenge>>;
  verifyOtpCode(
    challengeId: string,
    code: string,
  ): Promise<
    AuthServiceResponse<{
      verifiedPhoneNumber: string;
      serverSession?: ServerSessionSnapshot | null;
    }>
  >;
  resendPhoneOtp(
    challengeId: string,
    phoneDigits: string,
  ): Promise<AuthServiceResponse<OtpChallenge>>;
  submitProfileSetup(
    payload: UserProfileData,
    existingPreferences?: PassengerProfileDto['preferences'],
  ): Promise<
    AuthServiceResponse<
      UserProfileData & {
        user?: UserProfileDto;
        passengerProfile?: PassengerProfileDto;
      }
    >
  >;
}

function buildOtpChallenge(phoneDigits: string, isMock: boolean): OtpChallenge {
  const now = Date.now();
  const clean = normalizeIndianPhoneDigits(phoneDigits);
  return {
    challengeId: `${isMock ? 'mock' : 'ba'}-otp-${clean}-${now}`,
    phoneCountryCode: '+91',
    phoneNumber: formatIndianPhoneDisplay(clean),
    maskedPhoneNumber: maskIndianPhoneNumber(clean),
    expiresAt: now + 5 * 60 * 1000,
    resendAvailableAt: now + OTP_RESEND_SECONDS * 1000,
    isMock,
  };
}

function extractPhoneDigitsFromChallenge(challengeId: string): string | null {
  const parts = challengeId.split('-');
  const candidate = parts[2];
  if (candidate && /^\d{10}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

function toE164IndianPhone(digits: string): string {
  const clean = normalizeIndianPhoneDigits(digits);
  return `+91${clean}`;
}

function mapUserDtoToProfile(
  user: UserProfileDto,
  passengerProfile: PassengerProfileDto | null,
  driverProfile: DriverProfileDto | null,
  fallbackRole: AccountRole = 'PASSENGER',
): { role: AccountRole; profileComplete: boolean; profileData: UserProfileData } {
  const hasDriverIdentity =
    user.globalRole === 'INDIVIDUAL_DRIVER' ||
    Boolean(driverProfile) ||
    user.agencyMemberships.some((m) => m.role === 'AGENCY_DRIVER');

  const mappedRole: AccountRole = hasDriverIdentity ? 'DRIVER_CONDUCTOR' : fallbackRole;
  const hasRealName = Boolean(user.name && !/^User \d{4}$/.test(user.name.trim()));
  const phoneDisplay = user.phoneNumber
    ? formatIndianPhoneDisplay(normalizeIndianPhoneDigits(user.phoneNumber))
    : '';
  const prefs = passengerProfile?.preferences ?? null;
  const campus = typeof prefs?.campus === 'string' && prefs.campus.trim() ? prefs.campus : 'SRGI Campus';
  const studentId =
    typeof prefs?.studentId === 'string' && prefs.studentId.trim() ? prefs.studentId : undefined;
  const emergencyPhoneDisplay = passengerProfile?.emergencyContactPhone
    ? formatIndianPhoneDisplay(normalizeIndianPhoneDigits(passengerProfile.emergencyContactPhone))
    : undefined;

  const profileComplete =
    mappedRole === 'DRIVER_CONDUCTOR'
      ? Boolean(driverProfile && driverProfile.onboardingStatus !== 'NOT_STARTED')
      : Boolean(passengerProfile?.isProfileCompleted && hasRealName);

  return {
    role: mappedRole,
    profileComplete,
    profileData: {
      fullName: hasRealName ? user.name : '',
      email: user.email.endsWith('@users.ishaara.local') ? undefined : user.email,
      phoneNumber: phoneDisplay,
      phoneVerified: user.phoneNumberVerified,
      role: mappedRole,
      campus,
      ...(studentId ? { studentId } : {}),
      ...(passengerProfile?.emergencyContactName
        ? { emergencyContactName: passengerProfile.emergencyContactName }
        : {}),
      ...(emergencyPhoneDisplay ? { emergencyContact: emergencyPhoneDisplay } : {}),
    },
  };
}

function extractFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof IshaaraApiError) || !Array.isArray(err.details)) {
    return {};
  }
  const map: Record<string, string> = {};
  for (const detail of err.details) {
    if (!detail.field) continue;
    const key = detail.field
      .replace(/^body\./, '')
      .replace(/^preferences\./, '');
    if (key === 'name') map.fullName = detail.message;
    else if (key === 'emergencyContactPhone') map.emergencyContact = detail.message;
    else map[key] = detail.message;
  }
  return map;
}

/**
 * Authoritative Better Auth client adapter backed by ISHAARA unified backend (/api/v1/auth/*, /users/me, /passengers/me, /drivers/me).
 */
export const betterAuthService: AuthService = {
  isMockAdapter: false,

  async getServerSessionResult(signal?: AbortSignal): Promise<ServerSessionResult> {
    try {
      const session = await webApiClient.auth.getSession(signal);
      if (!session?.user) {
        return { status: 'unauthenticated', snapshot: null };
      }

      const user = await webApiClient.users.getMe(signal);

      const [passengerResult, driverResult] = await Promise.all([
        webApiClient.passengers.getMe(signal),
        webApiClient.drivers.getMe(signal).catch((err: unknown) => {
          if (
            err instanceof IshaaraApiError &&
            (err.status === 404 || err.code === 'DRIVER_NOT_FOUND')
          ) {
            return null;
          }
          throw err;
        }),
      ]);

      const mapped = mapUserDtoToProfile(user, passengerResult, driverResult);
      return {
        status: 'authenticated',
        snapshot: {
          user,
          passengerProfile: passengerResult,
          driverProfile: driverResult,
          role: mapped.role,
          profileComplete: mapped.profileComplete,
          verifiedPhoneNumber: mapped.profileData.phoneNumber || null,
          profileData: mapped.profileData,
        },
      };
    } catch (err) {
      if (err instanceof IshaaraApiError) {
        if (err.status === 401 || err.code === 'UNAUTHORIZED') {
          return { status: 'expired', snapshot: null, error: err.message };
        }
        if (err.code === 'REQUEST_ABORTED') {
          throw err;
        }
        return {
          status: 'error',
          snapshot: null,
          error: err.message || 'Unable to verify session with ISHAARA backend.',
        };
      }
      return {
        status: 'error',
        snapshot: null,
        error: err instanceof Error ? err.message : 'Network error verifying session.',
      };
    }
  },

  async getServerSession(signal?: AbortSignal): Promise<ServerSessionSnapshot | null> {
    try {
      const res = await betterAuthService.getServerSessionResult(signal);
      return res.snapshot;
    } catch {
      return null;
    }
  },

  async signOut(): Promise<void> {
    try {
      await webApiClient.auth.signOut();
    } catch {
      // Ignore network failure during logout cleanup; local state still resets.
    }
  },

  async startGoogleSignIn(intendedRole, nextPath) {
    try {
      const appUrl =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const safeNext =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
          ? nextPath
          : intendedRole === 'DRIVER_CONDUCTOR'
            ? '/driver/restoring'
            : '/passenger/dashboard';
      const res = await webApiClient.auth.signInSocialGoogle(`${appUrl}${safeNext}`);
      if (res?.url) {
        return {
          ok: true,
          isMock: false,
          data: {
            redirectUrl: res.url,
            email: '',
            displayName: '',
            suggestedPhoneDigits: '',
            requiresPhoneVerification: false,
            profileComplete: false,
          },
        };
      }

      const snapshot = await betterAuthService.getServerSession();
      if (snapshot) {
        return {
          ok: true,
          isMock: false,
          data: {
            email: snapshot.user.email,
            displayName: snapshot.user.name,
            suggestedPhoneDigits: normalizeIndianPhoneDigits(snapshot.user.phoneNumber ?? ''),
            requiresPhoneVerification: !snapshot.user.phoneNumberVerified,
            profileComplete: snapshot.profileComplete,
            existingProfile: snapshot.profileData,
          },
        };
      }

      return {
        ok: false,
        isMock: false,
        error: 'Google OAuth redirect URL was not returned by authentication server.',
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to initiate Google sign-in with backend.',
      };
    }
  },

  async startEmailSignIn() {
    return {
      ok: false,
      isMock: false,
      error:
        'Passwordless email sign-in is disabled on the backend. Use Phone OTP or Google Sign-In.',
    };
  },

  async requestPhoneOtp(phoneDigits) {
    const clean = normalizeIndianPhoneDigits(phoneDigits);
    if (clean.length !== 10) {
      return {
        ok: false,
        error: 'Invalid phone number. Please enter 10 digits.',
        isMock: false,
      };
    }

    try {
      await webApiClient.auth.sendPhoneOtp(toE164IndianPhone(clean));
      return {
        ok: true,
        isMock: false,
        data: buildOtpChallenge(clean, false),
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to dispatch OTP verification code.',
      };
    }
  },

  async verifyOtpCode(challengeId, code) {
    const cleanPhone = extractPhoneDigitsFromChallenge(challengeId);
    if (!cleanPhone) {
      return {
        ok: false,
        error: 'Verification session expired. Request a new code.',
        isMock: false,
      };
    }

    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      return {
        ok: false,
        error: 'Enter the 6-digit verification code.',
        isMock: false,
      };
    }

    try {
      await webApiClient.auth.verifyPhoneOtp({
        phoneNumber: toE164IndianPhone(cleanPhone),
        code: digits,
      });

      const snapshot = await betterAuthService.getServerSession();
      return {
        ok: true,
        isMock: false,
        data: {
          verifiedPhoneNumber: formatIndianPhoneDisplay(cleanPhone),
          serverSession: snapshot,
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        error:
          err instanceof Error ? err.message : 'Invalid or expired verification code.',
      };
    }
  },

  async resendPhoneOtp(challengeId, phoneDigits) {
    if (!challengeId) {
      return {
        ok: false,
        error: 'Unable to resend OTP without an active verification request.',
        isMock: false,
      };
    }
    return betterAuthService.requestPhoneOtp(phoneDigits);
  },

  async submitProfileSetup(payload, existingPreferences) {
    try {
      const updatedUser = await webApiClient.users.updateMe({
        name: payload.fullName.trim(),
      });

      let updatedPassenger: PassengerProfileDto | undefined;
      if (payload.role === 'PASSENGER') {
        const emergencyDigits = normalizeIndianPhoneDigits(payload.emergencyContact ?? '');
        const cleanPreferences: NonNullable<
          Parameters<typeof webApiClient.passengers.updateMe>[0]['preferences']
        > = {
          ...(existingPreferences?.preferredLanguage
            ? { preferredLanguage: existingPreferences.preferredLanguage }
            : {}),
          ...(existingPreferences?.seatPreference
            ? { seatPreference: existingPreferences.seatPreference }
            : {}),
          ...(typeof existingPreferences?.smsAlertsEnabled === 'boolean'
            ? { smsAlertsEnabled: existingPreferences.smsAlertsEnabled }
            : {}),
          ...(payload.campus?.trim() ? { campus: payload.campus.trim() } : {}),
          ...(payload.studentId?.trim() ? { studentId: payload.studentId.trim() } : {}),
        };

        updatedPassenger = await webApiClient.passengers.updateMe({
          ...(payload.emergencyContactName?.trim()
            ? { emergencyContactName: payload.emergencyContactName.trim() }
            : {}),
          ...(emergencyDigits.length === 10
            ? { emergencyContactPhone: toE164IndianPhone(emergencyDigits) }
            : {}),
          ...(Object.keys(cleanPreferences).length > 0
            ? { preferences: cleanPreferences }
            : {}),
        });
      }

      return {
        ok: true,
        isMock: false,
        data: {
          ...payload,
          phoneVerified: updatedUser.phoneNumberVerified,
          user: updatedUser,
          ...(updatedPassenger ? { passengerProfile: updatedPassenger } : {}),
        },
      };
    } catch (err) {
      return {
        ok: false,
        isMock: false,
        fieldErrors: extractFieldErrors(err),
        error:
          err instanceof Error
            ? err.message
            : 'Unable to save profile details to backend.',
      };
    }
  },
};

export const authService: AuthService = betterAuthService;
