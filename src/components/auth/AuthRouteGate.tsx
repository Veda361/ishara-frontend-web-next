'use client';

import Link from 'next/link';
import { AlertTriangle, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import type { UseAuthGuardResult } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import styles from './AuthRouteGate.module.css';

export interface AuthRouteGateProps {
  guard: UseAuthGuardResult;
  targetName: string;
}

export function AuthRouteGate({ guard, targetName }: AuthRouteGateProps) {
  const { resetSession } = useAuthSession();

  if (!guard.hydrated || guard.sessionStatus === 'loading') {
    return (
      <AuthLayout maxWidth="compact">
        <LoadingState label="Verifying your ISHAARA session..." />
      </AuthLayout>
    );
  }

  if (guard.reason === 'NETWORK_ERROR') {
    return (
      <AuthLayout
        maxWidth="compact"
        header={{ backHref: APP_ROUTES.home, backLabel: 'Home' }}
      >
        <div className={styles.root} role="alert">
          <div className={styles.iconWrap} aria-hidden="true">
            <AlertTriangle size={24} />
          </div>
          <h1 className={styles.title}>Connection Interrupted</h1>
          <p className={styles.description}>
            {guard.sessionError ??
              `We could not verify your session for ${targetName}. Check your network and retry without losing your account progress.`}
          </p>
          <div className={styles.actions}>
            <PrimaryButton
              type="button"
              variant="gradient"
              size="md"
              onClick={guard.retrySession}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Retry Session Check</span>
            </PrimaryButton>
          </div>
        </div>
      </AuthLayout>
    );
  }

  let title = 'Sign in to continue';
  let description = `An active ISHAARA session is required to open ${targetName}.`;
  let primaryHref = guard.redirectTo || APP_ROUTES.auth.login;
  let primaryLabel = 'Continue to Sign In';
  const showSignOut =
    guard.sessionStatus === 'authenticated' &&
    (guard.reason === 'ACCOUNT_SUSPENDED' ||
      guard.reason === 'DRIVER_APPROVAL_REQUIRED');

  if (guard.reason === 'SESSION_EXPIRED') {
    title = 'Session expired';
    description =
      'Your Better Auth session has expired or was revoked. Please sign in again to continue securely.';
    primaryLabel = 'Sign In Again';
  } else if (guard.reason === 'OTP_REQUIRED') {
    title = 'Phone verification required';
    description = `Verify your mobile number via OTP before accessing ${targetName}.`;
    primaryHref = APP_ROUTES.auth.login;
    primaryLabel = 'Start Verification';
  } else if (guard.reason === 'PROFILE_REQUIRED') {
    title = 'Complete your passenger profile';
    description =
      guard.decision.reason ||
      'Save your full name and emergency contact before accessing passenger ride tools.';
    primaryHref = APP_ROUTES.passenger.setupProfile;
    primaryLabel = 'Complete Profile Setup';
  } else if (guard.reason === 'DRIVER_APPROVAL_REQUIRED') {
    title = 'Driver verification required';
    description =
      guard.decision.reason ||
      'Complete driver onboarding and await verification approval before opening this workspace.';
    primaryHref = guard.redirectTo || APP_ROUTES.driver.onboarding;
    primaryLabel =
      primaryHref === APP_ROUTES.driver.status
        ? 'View Verification Status'
        : primaryHref === APP_ROUTES.driver.agencyStatus
          ? 'View Agency Membership Status'
          : 'Continue Driver Onboarding';
  } else if (guard.reason === 'ACCOUNT_SUSPENDED') {
    title = 'Account or membership restricted';
    description = guard.decision.reason;
    primaryHref = guard.redirectTo || APP_ROUTES.driver.status;
    primaryLabel = 'View Status Details';
  }

  return (
    <AuthLayout
      maxWidth="compact"
      header={{ backHref: APP_ROUTES.home, backLabel: 'Home' }}
    >
      <div className={styles.root}>
        <div className={styles.iconWrap} aria-hidden="true">
          {guard.reason === 'ACCOUNT_SUSPENDED' ||
          guard.reason === 'DRIVER_APPROVAL_REQUIRED' ? (
            <ShieldAlert size={24} />
          ) : (
            <Lock size={24} />
          )}
        </div>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          {primaryHref ? (
            <Link href={primaryHref}>
              <PrimaryButton type="button" variant="gradient" size="md">
                {primaryLabel}
              </PrimaryButton>
            </Link>
          ) : null}
          {showSignOut ? (
            <SecondaryButton type="button" size="md" onClick={resetSession}>
              Sign Out
            </SecondaryButton>
          ) : (
            <Link href={APP_ROUTES.auth.selectAccount}>
              <SecondaryButton type="button" size="md">
                Switch Portal
              </SecondaryButton>
            </Link>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}
