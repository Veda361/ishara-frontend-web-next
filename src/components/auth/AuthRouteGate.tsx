'use client';

import { Lock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import type { AuthGuardStatus } from '@/features/auth/hooks/useAuthGuard';
import styles from './AuthRouteGate.module.css';

export interface AuthRouteGateProps {
  guard: AuthGuardStatus;
  targetName: string;
}

export function AuthRouteGate({ guard, targetName }: AuthRouteGateProps) {
  if (!guard.hydrated) {
    return (
      <AuthLayout maxWidth="compact">
        <LoadingState
          label="Checking session state..."
          description={`Validating access to ${targetName}`}
        />
      </AuthLayout>
    );
  }

  let title = 'Authentication required';
  let description = `Complete the sign-in and verification flow before accessing ${targetName}.`;
  let primaryHref: string = APP_ROUTES.auth.login;
  let primaryLabel = 'Go to Sign In';

  if (guard.reason === 'OTP_REQUIRED') {
    title = 'Phone verification required';
    description = 'Verify the 6-digit OTP sent to your mobile number before continuing.';
    primaryHref = APP_ROUTES.auth.verifyOtp;
    primaryLabel = 'Complete OTP Verification';
  } else if (guard.reason === 'PROFILE_REQUIRED') {
    const isPassenger = guard.activeRole === 'PASSENGER';
    title = isPassenger ? 'Complete your student profile' : 'Profile setup required';
    description = isPassenger
      ? 'Finish completing your campus commute profile before searching or booking shuttle rides.'
      : 'Finish setting up your ISHAARA profile and selecting your role first.';
    primaryHref = isPassenger
      ? APP_ROUTES.passenger.setupProfile
      : APP_ROUTES.auth.setupProfile;
    primaryLabel = isPassenger ? 'Complete Your Profile' : 'Complete Profile Setup';
  } else if (guard.reason === 'ROLE_MISMATCH') {
    title = 'Role mismatch for this route';
    description = `Your active session role (${guard.activeRole === 'DRIVER_CONDUCTOR' ? 'Driver / Conductor' : 'Student / Passenger'}) does not match ${targetName}. Switch roles in Profile Setup or Account Selection.`;
    primaryHref =
      guard.activeRole === 'DRIVER_CONDUCTOR'
        ? APP_ROUTES.driver.onboarding
        : APP_ROUTES.passenger.dashboard;
    primaryLabel =
      guard.activeRole === 'DRIVER_CONDUCTOR'
        ? 'Go to Driver Onboarding'
        : 'Go to Passenger Dashboard';
  }

  return (
    <AuthLayout maxWidth="compact" header={{ backHref: APP_ROUTES.auth.login, backLabel: 'Sign In' }}>
      <div className={styles.root}>
        <span className={styles.iconWrap} aria-hidden="true">
          <Lock size={22} />
        </span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          <PrimaryButton href={primaryHref} variant="gradient" size="md">
            {primaryLabel}
          </PrimaryButton>
          <SecondaryButton href={APP_ROUTES.auth.selectAccount} size="md">
            Account Selection
          </SecondaryButton>
        </div>
      </div>
    </AuthLayout>
  );
}

