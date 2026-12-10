import type { AccountRole, OtpChallenge, UserProfileData } from '@/types/auth';
import { OTP_RESEND_SECONDS } from '@/lib/constants';
import {
  formatIndianPhoneDisplay,
  maskIndianPhoneNumber,
  normalizeIndianPhoneDigits,
} from '@/features/auth/schemas/authSchemas';

export interface AuthServiceResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
  isMock: boolean;
}

export interface GoogleLoginResult {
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

export interface AuthService {
  readonly isMockAdapter: boolean;
  startGoogleSignIn(
    intendedRole: AccountRole,
    options?: { simulateReturningStudent?: boolean },
  ): Promise<AuthServiceResponse<GoogleLoginResult>>;
  startEmailSignIn(email: string): Promise<AuthServiceResponse<EmailLoginResult>>;
  requestPhoneOtp(phoneDigits: string): Promise<AuthServiceResponse<OtpChallenge>>;
  verifyOtpCode(challengeId: string, code: string): Promise<AuthServiceResponse<{ verifiedPhoneNumber: string }>>;
  resendPhoneOtp(challengeId: string, phoneDigits: string): Promise<AuthServiceResponse<OtpChallenge>>;
  submitProfileSetup(payload: UserProfileData): Promise<AuthServiceResponse<UserProfileData>>;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function buildMockChallenge(phoneDigits: string): OtpChallenge {
  const now = Date.now();
  const clean = normalizeIndianPhoneDigits(phoneDigits);
  return {
    challengeId: `mock-otp-${clean}-${now}`,
    phoneCountryCode: '+91',
    phoneNumber: formatIndianPhoneDisplay(clean),
    maskedPhoneNumber: maskIndianPhoneNumber(clean),
    expiresAt: now + 5 * 60 * 1000,
    resendAvailableAt: now + OTP_RESEND_SECONDS * 1000,
    isMock: true,
  };
}

/**
 * Explicit development mock authentication adapter.
 * No real OAuth tokens or SMS OTPs are issued here.
 * Replace this adapter with real HTTP client calls in Phase 2 backend integration.
 */
export const mockAuthAdapter: AuthService = {
  isMockAdapter: true,

  async startGoogleSignIn(intendedRole, options) {
    await wait(420);
    if (!intendedRole) {
      return {
        ok: false,
        error: 'Unable to determine account role for Google sign-in.',
        isMock: true,
      };
    }

    if (intendedRole === 'PASSENGER' && options?.simulateReturningStudent) {
      return {
        ok: true,
        isMock: true,
        data: {
          email: 'aarav.sharma@srgi.edu.in',
          displayName: 'Aarav Sharma',
          avatarUrl: '/images/mock-passenger-avatar.png',
          suggestedPhoneDigits: '9876543210',
          requiresPhoneVerification: false,
          profileComplete: true,
          existingProfile: {
            fullName: 'Aarav Sharma',
            email: 'aarav.sharma@srgi.edu.in',
            phoneNumber: '+91 98765 43210',
            phoneVerified: true,
            role: 'PASSENGER',
            campus: 'SRGI Campus',
            studentId: 'SRGI2024',
            emergencyContactName: 'Rajesh Sharma',
            emergencyContact: '+91 91234 56789',
          },
        },
      };
    }

    return {
      ok: true,
      isMock: true,
      data: {
        email:
          intendedRole === 'PASSENGER'
            ? 'aarav.sharma@srgi.edu.in'
            : 'rohan.verma.dev@example.edu',
        displayName:
          intendedRole === 'PASSENGER' ? 'Aarav Sharma' : 'Rohan Verma',
        avatarUrl:
          intendedRole === 'PASSENGER'
            ? '/images/mock-passenger-avatar.png'
            : undefined,
        suggestedPhoneDigits: '9876543210',
        requiresPhoneVerification: true,
        profileComplete: false,
      },
    };
  },

  async startEmailSignIn(email) {
    await wait(380);
    const normalized = email.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return {
        ok: false,
        error: 'Enter a valid email address.',
        isMock: true,
      };
    }

    if (normalized.endsWith('@invalid.test')) {
      return {
        ok: false,
        error: 'Mock email authentication rejected this test domain.',
        isMock: true,
      };
    }

    return {
      ok: true,
      isMock: true,
      data: {
        email: normalized,
        requiresOtpVerification: false,
        suggestedPhoneDigits: '9876543210',
      },
    };
  },

  async requestPhoneOtp(phoneDigits) {
    await wait(380);
    const clean = normalizeIndianPhoneDigits(phoneDigits);
    if (clean.length !== 10) {
      return {
        ok: false,
        error: 'Invalid phone number. Please enter 10 digits.',
        isMock: true,
      };
    }

    return {
      ok: true,
      isMock: true,
      data: buildMockChallenge(clean),
    };
  },

  async verifyOtpCode(challengeId, code) {
    await wait(450);
    if (!challengeId) {
      return {
        ok: false,
        error: 'Verification session expired. Request a new code.',
        isMock: true,
      };
    }

    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      return {
        ok: false,
        error: 'Enter the 6-digit verification code.',
        isMock: true,
      };
    }

    // Dedicated deterministic failure code for frontend QA testing
    if (digits === '000000') {
      return {
        ok: false,
        error: 'Invalid verification code (mock rejection for 000000). Please try again.',
        isMock: true,
      };
    }

    const parts = challengeId.split('-');
    const phoneDigits = parts[2] ?? '9876543210';

    return {
      ok: true,
      isMock: true,
      data: {
        verifiedPhoneNumber: formatIndianPhoneDisplay(phoneDigits),
      },
    };
  },

  async resendPhoneOtp(challengeId, phoneDigits) {
    await wait(320);
    if (!challengeId) {
      return {
        ok: false,
        error: 'Unable to resend OTP without an active verification request.',
        isMock: true,
      };
    }
    return {
      ok: true,
      isMock: true,
      data: buildMockChallenge(phoneDigits),
    };
  },

  async submitProfileSetup(payload) {
    await wait(380);
    return {
      ok: true,
      isMock: true,
      data: payload,
    };
  },
};

export const authService: AuthService = mockAuthAdapter;

