'use client';

import type { AccountRole, AuthVerificationStep } from '@/types/auth';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

export interface AuthGuardRequirements {
  minStep: AuthVerificationStep;
  requiredRole?: AccountRole;
}

export interface AuthGuardStatus {
  hydrated: boolean;
  authorized: boolean;
  reason: 'OK' | 'UNAUTHENTICATED' | 'OTP_REQUIRED' | 'PROFILE_REQUIRED' | 'ROLE_MISMATCH';
  activeRole: AccountRole | null;
}

const STEP_RANK: Record<AuthVerificationStep, number> = {
  UNAUTHENTICATED: 0,
  OTP_PENDING: 1,
  OTP_VERIFIED: 2,
  PROFILE_COMPLETED: 3,
};

/**
 * Evaluates typed application authentication state instead of trusting raw URL access.
 */
export function useAuthGuard({
  minStep,
  requiredRole,
}: AuthGuardRequirements): AuthGuardStatus {
  const { state, hydrated } = useAuthSession();

  if (!hydrated) {
    return {
      hydrated: false,
      authorized: false,
      reason: 'UNAUTHENTICATED',
      activeRole: null,
    };
  }

  const currentRank = STEP_RANK[state.step];
  const requiredRank = STEP_RANK[minStep];

  if (currentRank < requiredRank) {
    if (state.step === 'UNAUTHENTICATED') {
      return {
        hydrated: true,
        authorized: false,
        reason: 'UNAUTHENTICATED',
        activeRole: null,
      };
    }
    if (state.step === 'OTP_PENDING') {
      return {
        hydrated: true,
        authorized: false,
        reason: 'OTP_REQUIRED',
        activeRole: state.intendedRole,
      };
    }
    return {
      hydrated: true,
      authorized: false,
      reason: 'PROFILE_REQUIRED',
      activeRole: state.intendedRole,
    };
  }

  const activeRole = state.profile?.role ?? state.intendedRole;
  if (requiredRole && activeRole !== requiredRole) {
    return {
      hydrated: true,
      authorized: false,
      reason: 'ROLE_MISMATCH',
      activeRole,
    };
  }

  return {
    hydrated: true,
    authorized: true,
    reason: 'OK',
    activeRole,
  };
}

