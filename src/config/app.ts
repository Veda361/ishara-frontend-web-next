export const APP_CONFIG = {
  brandName: 'ISHAARA',
  tagline: 'Your Campus Commute, Simplified',
  secondaryTagline: 'Safe. Reliable. Together.',
  description:
    'Unified campus shuttle and shared commute platform connecting students, faculty, and verified bus & auto operators across campus routes.',
  authMode:
    process.env.NEXT_PUBLIC_ENABLE_MOCK_AUTH === 'true' && process.env.NODE_ENV !== 'production'
      ? ('mock-development' as const)
      : ('better-auth' as const),
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001',
} as const;

/**
 * Document upload & verification is mandatory across onboarding workflows so every
 * submitted driver application persists a real VerificationCase and DocumentRecord set.
 */
export function isDocumentVerificationDisabled(): boolean {
  return false;
}
