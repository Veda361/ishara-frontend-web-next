'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  CircleDot,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { resolveUserRouteDecision } from '@/features/auth/utils/routeDecision';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import type { SessionRestoreStepState } from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './SessionRestorationScreen.module.css';

const INITIAL_STEPS: SessionRestoreStepState[] = [
  {
    id: 'account',
    label: 'Checking Better Auth session',
    status: 'PENDING',
    detail: 'Verifying your authenticated session with the backend',
  },
  {
    id: 'profile',
    label: 'Loading driver profile & agency links',
    status: 'PENDING',
    detail: 'Reading /api/v1/drivers/me and /users/me from server',
  },
  {
    id: 'trips',
    label: 'Checking verification & vehicle status',
    status: 'PENDING',
    detail: 'Checking verification status and authorized vehicles',
  },
  {
    id: 'dashboard',
    label: 'Resolving server destination',
    status: 'PENDING',
    detail: 'Computing authorized driver workspace route',
  },
];

export function SessionRestorationScreen() {
  const router = useRouter();
  const { refreshServerSession } = useAuthSession();
  const { syncFromServer } = useDriverOnboarding();
  const [steps, setSteps] = useState<SessionRestoreStepState[]>(INITIAL_STEPS);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [running, setRunning] = useState(true);

  const updateStep = useCallback(
    (
      id: SessionRestoreStepState['id'],
      patch: Partial<SessionRestoreStepState>,
    ) => {
      setSteps((prev) =>
        prev.map((step) => (step.id === id ? { ...step, ...patch } : step)),
      );
    },
    [],
  );

  const runRestore = useCallback(async () => {
    setRunning(true);
    setErrorMessage(null);
    setSteps(INITIAL_STEPS);

    updateStep('account', { status: 'LOADING' });
    const sessionResult = await refreshServerSession();

    if (
      sessionResult.status === 'unauthenticated' ||
      sessionResult.status === 'expired'
    ) {
      updateStep('account', {
        status: 'ERROR',
        detail:
          sessionResult.status === 'expired'
            ? 'Session expired. Redirecting to login.'
            : 'No active session found. Redirecting to login.',
      });
      setRunning(false);
      router.replace(APP_ROUTES.driver.login);
      return;
    }

    if (sessionResult.status === 'error' || !sessionResult.snapshot) {
      updateStep('account', {
        status: 'ERROR',
        detail: sessionResult.error ?? 'Network error while verifying session.',
      });
      setErrorMessage(
        sessionResult.error ??
          'We could not restore your driver session due to a network issue.',
      );
      setRunning(false);
      return;
    }

    updateStep('account', {
      status: 'DONE',
      detail: 'Authenticated Better Auth session verified',
    });

    updateStep('profile', { status: 'LOADING' });
    await syncFromServer();
    updateStep('profile', {
      status: 'DONE',
      detail: sessionResult.snapshot.driverProfile
        ? `Driver profile (${sessionResult.snapshot.driverProfile.driverCategory}) restored`
        : 'No driver profile initialized yet',
    });

    updateStep('trips', { status: 'LOADING' });
    const decision = resolveUserRouteDecision({
      sessionStatus: 'authenticated',
      user: sessionResult.snapshot.user,
      passengerProfile: sessionResult.snapshot.passengerProfile,
      driverProfile: sessionResult.snapshot.driverProfile,
      targetPortal: 'DRIVER',
      intendedRole: 'DRIVER_CONDUCTOR',
    });
    updateStep('trips', {
      status: 'DONE',
      detail: decision.reason,
    });

    updateStep('dashboard', {
      status: 'DONE',
      detail: `Ready: ${decision.redirectTo ?? APP_ROUTES.driver.onboarding}`,
    });

    setRunning(false);
    router.replace(decision.redirectTo ?? APP_ROUTES.driver.onboarding);
  }, [refreshServerSession, router, syncFromServer, updateStep]);

  useEffect(() => {
    void runRestore();
  }, [runRestore]);

  return (
    <OnboardingShell
      maxWidth="sm"
      header={
        <OnboardingHeader
          title="Restoring Session"
          onBack={() => router.push(APP_ROUTES.driver.login)}
          backLabel="Login"
        />
      }
    >
      <div className={styles.root}>
        <Image
          src="/images/driver/driver-sync-avatar.png"
          alt="Driver account restoration"
          width={140}
          height={140}
          priority
          className={styles.avatarImg}
        />

        <div className={styles.copyBlock}>
          <span className={styles.pill}>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Server-Authoritative Sync</span>
          </span>
          <h1 className={styles.heading}>Restoring your account</h1>
          <p className={styles.subtitle}>
            Synchronizing your driver onboarding, agency memberships, and
            verification status from ISHAARA servers.
          </p>
        </div>

        <ErrorMessage message={errorMessage} />

        <ul className={styles.checklist} aria-live="polite">
          {steps.map((step) => (
            <li
              key={step.id}
              className={cn(
                styles.stepItem,
                step.status === 'DONE' && styles.stepItemDone,
                step.status === 'LOADING' && styles.stepItemLoading,
                step.status === 'ERROR' && styles.stepItemError,
              )}
            >
              <span className={styles.stepIcon} aria-hidden="true">
                {step.status === 'DONE' ? (
                  <CheckCircle2 size={18} />
                ) : step.status === 'ERROR' ? (
                  <XCircle size={18} />
                ) : step.status === 'LOADING' ? (
                  <RefreshCw size={18} className={styles.spinIcon} />
                ) : (
                  <CircleDot size={18} />
                )}
              </span>

              <div className={styles.stepCopy}>
                <p className={styles.stepLabel}>{step.label}</p>
                <p className={styles.stepDetail}>{step.detail}</p>
              </div>
            </li>
          ))}
        </ul>

        {errorMessage && !running ? (
          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
            <PrimaryButton
              type="button"
              variant="driver"
              size="lg"
              fullWidth
              onClick={() => void runRestore()}
            >
              Retry Session Restore
            </PrimaryButton>
            <SecondaryButton
              href={APP_ROUTES.driver.login}
              size="lg"
              fullWidth
            >
              Back to Login
            </SecondaryButton>
          </div>
        ) : null}
      </div>
    </OnboardingShell>
  );
}
