import type { AuthProviderPlaceholder, LinkedAccount } from '@/types/auth';

/**
 * Development-only mock accounts representing multiple ISHAARA roles
 * linked under a single Google identity (matching Figma frame 29:121 behavior).
 * Replace with real API-hydrated accounts when backend OAuth is connected.
 */
export const MOCK_GOOGLE_IDENTITY = {
  googleAccountId: 'mock-google-sub-001',
  displayEmail: 'rohan.verma.dev@example.edu',
  providerLabel: 'Google Account (Development Mock)',
} as const;

export const MOCK_LINKED_ACCOUNTS: readonly LinkedAccount[] = [
  {
    id: 'mock-acc-driver-01',
    googleAccountId: MOCK_GOOGLE_IDENTITY.googleAccountId,
    fullName: 'Rohan Verma',
    role: 'DRIVER_CONDUCTOR',
    roleLabel: 'Driver / Conductor',
    phoneNumber: '+91 90000 11223',
    email: MOCK_GOOGLE_IDENTITY.displayEmail,
    avatarUrl: '/images/mock-driver-avatar.png',
    campusLabel: 'North Campus Shuttle Fleet',
    verificationStatus: 'VERIFIED',
    metadataNote: 'Development mock account · Route & trip operator profile',
  },
  {
    id: 'mock-acc-passenger-01',
    googleAccountId: MOCK_GOOGLE_IDENTITY.googleAccountId,
    fullName: 'Rohan Verma',
    role: 'PASSENGER',
    roleLabel: 'Passenger / User',
    phoneNumber: '+91 90000 11223',
    email: MOCK_GOOGLE_IDENTITY.displayEmail,
    avatarUrl: '/images/mock-passenger-avatar.png',
    campusLabel: 'Main University Campus',
    verificationStatus: 'VERIFIED',
    metadataNote: 'Development mock account · Student & daily commuter profile',
  },
];

export const GOOGLE_AUTH_PLACEHOLDER: AuthProviderPlaceholder = {
  provider: 'GOOGLE_OAUTH',
  configured: false,
  message:
    'Google OAuth account switching is not configured in this frontend foundation milestone. Connect NEXT_PUBLIC_GOOGLE_CLIENT_ID and backend session endpoints in Phase 2 to switch Google identities.',
};

