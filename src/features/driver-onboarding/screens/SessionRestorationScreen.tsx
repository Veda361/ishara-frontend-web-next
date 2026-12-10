'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Check, Circle, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import type { SessionRestoreStepState } from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './SessionRestorationScreen.module.css';

const INITIAL_STEPS: readonly SessionRestoreStepState[] = [
  {
    id: 'account',
    label: 'Checking account',
    status: 'PENDING',
    detail: 'Waiting...',
  },
  {
    id: 'profile',
    label: 'Loading driver profile',
    status: 'PENDING',
    detail: 'Waiting...',
  },
  {
    id: 'trips',
    label: 'Getting your trips',
    status: 'PENDING',
    detail: 'Waiting...',
  },
  {
    id: 'dashboard',
    label: 'Preparing dashboard',
    status: 'PENDING',
    detail: 'Almost there...',
  },
];

export function SessionRestorationScreen() {
  const router = useRouter();
  const { state: authState, hydrated: authHydrated } = useAuthSession();
  const { data: onboardingData, hydrated: onboardingHydrated } =
    useDriverOnboarding();

  const [steps, setSteps] = useState<readonly SessionRestoreStepState[]>(INITIAL_STEPS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const updateStep = useCallback(
    (
      id: SessionRestoreStepState['id'],
      status: SessionRestoreStepState['status'],
      detail: string,
    ) => {
      setSteps((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status, detail } : s)),
      );
    },
    [],
  );

  const runRestoration = useCallback(async () => {
    setErrorMsg(null);
    setSteps(INITIAL_STEPS);
    setIsRunning(true);

    // 1. Check account session
    updateStep('account', 'LOADING', 'Verifying session...');
    const s1 = await driverOnboardingService.restoreStepProgress('account');
    if (!s1.ok || authState.step === 'UNAUTHENTICATED') {
      updateStep('account', 'ERROR', 'Session expired');
      setErrorMsg('Your sign-in session is missing or expired. Please log in again.');
      setIsRunning(false);
      return;
    }
    updateStep('account', 'DONE', 'Done');

    // 2. Load driver profile & onboarding draft
    updateStep('profile', 'LOADING', 'Loading draft...');
    const s2 = await driverOnboardingService.restoreStepProgress('profile');
    if (!s2.ok) {
      updateStep('profile', 'ERROR', 'Network error');
      setErrorMsg('Failed to load driver profile. Check connection and retry.');
      setIsRunning(false);
      return;
    }
    updateStep('profile', 'DONE', 'Done');

    // 3. Check trips / verification status
    updateStep('trips', 'LOADING', 'Please wait...');
    const s3 = await driverOnboardingService.checkVerificationStatus(onboardingData);
    if (!s3.ok) {
      updateStep('trips', 'ERROR', 'Could not check status');
      setErrorMsg('Unable to check driver status right now. Retry below.');
      setIsRunning(false);
      return;
    }
    updateStep('trips', 'DONE', 'Done');

    // 4. Prepare destination route based on actual onboarding/approval state
    updateStep('dashboard', 'LOADING', 'Resolving next step...');
    await driverOnboardingService.restoreStepProgress('dashboard');
    updateStep('dashboard', 'DONE', 'Done');

    setIsRunning(false);
    const destination = getDriverResumeDestination(onboardingData);
    router.replace(destination);
  }, [authState.step, onboardingData, router, updateStep]);

  useEffect(() => {
    if (!authHydrated || !onboardingHydrated) return;
    void runRestoration();
  }, [authHydrated, onboardingHydrated, runRestoration]);

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <BrandLogo variant="pin" size="md" showTagline />

        <div className={styles.illustrationWrap}>
          <Image
            src="/images/driver/driver-session-bus.png"
            alt="ISHAARA campus shuttle at a bus stop"
            width={1168}
            height={510}
            priority
            className={styles.illustration}
          />
        </div>

        <div className={styles.spinnerRow} aria-hidden="true">
          <Loader2
            size={36}
            className={cn(styles.spinner, isRunning && styles.spinning)}
          />
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.heading}>Restoring your session...</h1>
          <p className={styles.subtitle}>
            Please wait while we set up your app.
          </p>
        </div>

        <ol className={styles.checklist} aria-label="Session restoration progress">
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            return (
              <li key={step.id} className={styles.checkItem}>
                <div className={styles.rail}>
                  <span
                    className={cn(
                      styles.dot,
                      step.status === 'DONE' && styles.dotDone,
                      step.status === 'LOADING' && styles.dotLoading,
                      step.status === 'ERROR' && styles.dotError,
                    )}
                    aria-hidden="true"
                  >
                    {step.status === 'DONE' ? <Check size={14} strokeWidth={2.6} /> : null}
                    {step.status === 'LOADING' ? <span className={styles.innerDot} /> : null}
                    {step.status === 'PENDING' ? <Circle size={8} /> : null}
                  </span>
                  {!isLast ? <span className={styles.line} aria-hidden="true" /> : null}
                </div>

                <div className={styles.stepCopy}>
                  <span className={styles.stepLabel}>{step.label}</span>
                  <span className={styles.stepDetail}>{step.detail}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <ErrorMessage message={errorMsg} />

        {errorMsg ? (
          <div className={styles.recoveryActions}>
            <PrimaryButton variant="driver" size="md" onClick={runRestoration}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Retry</span>
            </PrimaryButton>
            <SecondaryButton href={APP_ROUTES.driver.login} size="md">
              Go to Driver Login
            </SecondaryButton>
          </div>
        ) : null}

        <div className={styles.secureCard}>
          <span className={styles.secureIcon} aria-hidden="true">
            <ShieldCheck size={18} />
          </span>
          <div>
            <p className={styles.secureTitle}>Secure and Private</p>
            <p className={styles.secureText}>
              Your information is safe with us.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

