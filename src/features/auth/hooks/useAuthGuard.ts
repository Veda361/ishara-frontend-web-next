'use client';

import { useMemo } from 'react';
import { APP_ROUTES, type AppRoutePath } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  resolveUserRouteDecision,
  type AuthSessionStatus,
  type RouteDecisionResult,
} from '@/features/auth/utils/routeDecision';
import type { AccountRole, AuthVerificationStep } from '@/types/auth';

export interface UseAuthGuardOptions {
  minStep: AuthVerificationStep;
  requiredRole?: AccountRole;
  redirectUnauthenticatedTo?: AppRoutePath;
  requireApprovedDriver?: boolean;
  requirePublishingPermission?: boolean;
}

export interface UseAuthGuardResult {
  hydrated: boolean;
  authorized: boolean;
  sessionStatus: AuthSessionStatus;
  sessionError: string | null;
  reason:
    | 'LOADING'
    | 'NETWORK_ERROR'
    | 'SESSION_EXPIRED'
    | 'UNAUTHENTICATED'
    | 'OTP_REQUIRED'
    | 'PROFILE_REQUIRED'
    | 'DRIVER_APPROVAL_REQUIRED'
    | 'ACCOUNT_SUSPENDED'
    | 'ROLE_MISMATCH'
    | 'AUTHORIZED';
  activeRole: AccountRole;
  redirectTo: string;
  decision: RouteDecisionResult;
  retrySession: () => void;
}

export function useAuthGuard(options: UseAuthGuardOptions): UseAuthGuardResult {
  const {
    state,
    hydrated,
    sessionStatus,
    sessionError,
    user,
    passengerProfile,
    driverProfile,
    refreshServerSession,
  } = useAuthSession();

  const {
    minStep,
    requiredRole,
    redirectUnauthenticatedTo,
    requireApprovedDriver = false,
    requirePublishingPermission = false,
  } = options;

  return useMemo(() => {
    const activeRole = state.profile?.role ?? state.intendedRole;

    // /verify-otp runs while OTP challenge is still pending before Better Auth cookie exists
    if (minStep === 'OTP_PENDING') {
      if (!hydrated) {
        return {
          hydrated: false,
          authorized: false,
          sessionStatus,
          sessionError,
          reason: 'LOADING',
          activeRole,
          redirectTo: APP_ROUTES.auth.login,
          decision: resolveUserRouteDecision({
            sessionStatus: 'loading',
            user: null,
            passengerProfile: null,
            driverProfile: null,
            targetPortal: 'SHARED',
          }),
          retrySession: () => void refreshServerSession(),
        };
      }

      const otpActive =
        Boolean(state.otpChallenge) ||
        sessionStatus === 'authenticated' ||
        state.step === 'OTP_PENDING' ||
        state.step === 'OTP_VERIFIED' ||
        state.step === 'PROFILE_COMPLETED';

      return {
        hydrated: true,
        authorized: otpActive,
        sessionStatus,
        sessionError,
        reason: otpActive ? 'AUTHORIZED' : 'OTP_REQUIRED',
        activeRole,
        redirectTo: redirectUnauthenticatedTo ?? APP_ROUTES.auth.login,
        decision: resolveUserRouteDecision({
          sessionStatus,
          user,
          passengerProfile,
          driverProfile,
          targetPortal: 'SHARED',
          allowIncompleteProfile: true,
          allowUnapprovedDriver: true,
        }),
        retrySession: () => void refreshServerSession(),
      };
    }

    const decision = resolveUserRouteDecision({
      sessionStatus: hydrated ? sessionStatus : 'loading',
      user,
      passengerProfile,
      driverProfile,
      targetPortal:
        requiredRole === 'DRIVER_CONDUCTOR'
          ? 'DRIVER'
          : requiredRole === 'PASSENGER'
            ? 'PASSENGER'
            : 'SHARED',
      intendedRole: state.intendedRole,
      allowIncompleteProfile: minStep === 'OTP_VERIFIED',
      allowUnapprovedDriver: !requireApprovedDriver,
    });

    if (decision.code === 'LOADING') {
      return {
        hydrated: false,
        authorized: false,
        sessionStatus: 'loading',
        sessionError,
        reason: 'LOADING',
        activeRole,
        redirectTo: redirectUnauthenticatedTo ?? APP_ROUTES.auth.login,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (decision.code === 'NETWORK_ERROR') {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus: 'error',
        sessionError,
        reason: 'NETWORK_ERROR',
        activeRole,
        redirectTo: '',
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (decision.code === 'SESSION_EXPIRED') {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus: 'expired',
        sessionError,
        reason: 'SESSION_EXPIRED',
        activeRole,
        redirectTo:
          redirectUnauthenticatedTo ??
          decision.redirectTo ??
          APP_ROUTES.auth.login,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (decision.code === 'UNAUTHENTICATED') {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus,
        sessionError,
        reason: 'UNAUTHENTICATED',
        activeRole,
        redirectTo:
          redirectUnauthenticatedTo ??
          decision.redirectTo ??
          (requiredRole === 'DRIVER_CONDUCTOR'
            ? APP_ROUTES.driver.login
            : APP_ROUTES.auth.login),
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (
      decision.code === 'ACCOUNT_RESTRICTED' ||
      decision.code === 'DRIVER_OR_AGENCY_SUSPENDED'
    ) {
      return {
        hydrated: true,
        authorized:
          decision.code === 'DRIVER_OR_AGENCY_SUSPENDED' && !requireApprovedDriver,
        sessionStatus,
        sessionError,
        reason: 'ACCOUNT_SUSPENDED',
        activeRole,
        redirectTo: decision.redirectTo ?? APP_ROUTES.driver.status,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (decision.code === 'PASSENGER_PROFILE_INCOMPLETE' && !decision.authorized) {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus,
        sessionError,
        reason: 'PROFILE_REQUIRED',
        activeRole,
        redirectTo: APP_ROUTES.passenger.setupProfile,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (
      requireApprovedDriver &&
      (!decision.isApprovedDriver ||
        (requirePublishingPermission && !decision.canPublishJourneys))
    ) {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus,
        sessionError,
        reason: 'DRIVER_APPROVAL_REQUIRED',
        activeRole,
        redirectTo: decision.redirectTo ?? APP_ROUTES.driver.onboarding,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    if (!decision.authorized) {
      return {
        hydrated: true,
        authorized: false,
        sessionStatus,
        sessionError,
        reason: 'DRIVER_APPROVAL_REQUIRED',
        activeRole,
        redirectTo: decision.redirectTo ?? APP_ROUTES.driver.onboarding,
        decision,
        retrySession: () => void refreshServerSession(),
      };
    }

    return {
      hydrated: true,
      authorized: true,
      sessionStatus,
      sessionError,
      reason: 'AUTHORIZED',
      activeRole,
      redirectTo: decision.redirectTo ?? APP_ROUTES.home,
      decision,
      retrySession: () => void refreshServerSession(),
    };
  }, [
    driverProfile,
    hydrated,
    minStep,
    passengerProfile,
    redirectUnauthenticatedTo,
    refreshServerSession,
    requireApprovedDriver,
    requirePublishingPermission,
    requiredRole,
    sessionError,
    sessionStatus,
    state.intendedRole,
    state.otpChallenge,
    state.profile?.role,
    state.step,
    user,
  ]);
}
