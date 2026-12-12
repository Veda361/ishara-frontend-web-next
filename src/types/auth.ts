import type { AppRoutePath } from '@/config/routes';

export type AccountRole = 'DRIVER_CONDUCTOR' | 'PASSENGER';

export type AuthMethod = 'GOOGLE' | 'PHONE_OTP' | 'GOOGLE_MOCK' | 'EMAIL_MOCK';

export type AuthVerificationStep =
  | 'UNAUTHENTICATED'
  | 'OTP_PENDING'
  | 'OTP_VERIFIED'
  | 'PROFILE_COMPLETED';

export interface LinkedAccount {
  id: string;
  googleAccountId: string;
  fullName: string;
  role: AccountRole;
  roleLabel: string;
  phoneNumber: string;
  email: string;
  avatarUrl: string;
  campusLabel: string;
  verificationStatus: 'VERIFIED' | 'PENDING_REVIEW';
  metadataNote: string;
}

export interface AuthProviderPlaceholder {
  provider: 'GOOGLE_OAUTH';
  configured: boolean;
  message: string;
}

export interface RoleNavigationTarget {
  role: AccountRole;
  destination: AppRoutePath;
  ctaLabel: string;
  roleTitle: string;
  summary: string;
}

export interface OtpChallenge {
  challengeId: string;
  phoneCountryCode: string;
  phoneNumber: string;
  maskedPhoneNumber: string;
  expiresAt: number;
  resendAvailableAt: number;
  isMock: boolean;
}

export interface UserProfileData {
  fullName: string;
  email?: string;
  phoneNumber: string;
  phoneVerified?: boolean;
  role: AccountRole;
  campus: string;
  studentId?: string;
  emergencyContactName?: string;
  emergencyContact?: string;
}

export interface AuthSessionState {
  step: AuthVerificationStep;
  authMethod: AuthMethod | null;
  intendedRole: AccountRole;
  googleEmail?: string;
  googleName?: string;
  googleAvatarUrl?: string;
  authEmail?: string;
  postOtpRoute?: AppRoutePath;
  otpChallenge: OtpChallenge | null;
  verifiedPhoneNumber: string | null;
  profile: UserProfileData | null;
  isMockSession: boolean;
}
