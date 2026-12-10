import type { AccountRole, RoleNavigationTarget } from '@/types/auth';
import { APP_ROUTES } from '@/config/routes';

export const ROLE_NAVIGATION_MAP: Record<AccountRole, RoleNavigationTarget> = {
  DRIVER_CONDUCTOR: {
    role: 'DRIVER_CONDUCTOR',
    destination: APP_ROUTES.driver.onboarding,
    ctaLabel: 'Continue as Driver',
    roleTitle: 'Driver / Conductor',
    summary: 'Operate campus shuttle routes, complete driver verification, and accept passenger requests.',
  },
  PASSENGER: {
    role: 'PASSENGER',
    destination: APP_ROUTES.passenger.dashboard,
    ctaLabel: 'Continue as Passenger',
    roleTitle: 'Student / Passenger',
    summary: 'Find campus shuttles, track live arrival stops, and manage your daily commute.',
  },
};

export const CAMPUS_OPTIONS = [
  'SRGI Campus',
  'Bundelkhand University',
  'MLB Medical College Gate',
  'St. Xavier School Campus',
  'Main University Campus',
  'North Campus Hub',
  'Civil Lines Transit Point',
] as const;

export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 24;

export const BREAKPOINTS = {
  mobileSmall: 360,
  mobile: 390,
  tablet: 768,
  laptop: 1366,
  desktop: 1440,
} as const;
