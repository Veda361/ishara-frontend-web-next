'use client';

import Image from 'next/image';
import { Bell, Home } from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  StatusTimeline,
  type TimelineItem,
} from '@/features/driver-onboarding/components/StatusTimeline';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import styles from './StatusScreens.module.css';

function formatSubmittedTimestamp(iso: string | null): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Just now';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ApplicationSubmittedScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data } = useDriverOnboarding();

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Application Submitted" />
    );
  }

  const hasPersistedSubmission =
    data.applicationStatus !== 'DRAFT' &&
    (Boolean(data.serverVerification?.activeCaseId) ||
      data.applicationStatus === 'APPROVED');

  if (!hasPersistedSubmission) {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={styles.heroBanner}>
          <h1 className={styles.heading}>Application Not Submitted Yet</h1>
          <p className={styles.subtitle}>
            {data.serverDriverProfile?.onboardingStatus === 'PROFILE_COMPLETED'
              ? 'Profile completed. Please upload and submit your required documents to start verification.'
              : 'Complete and submit your onboarding details and documents before viewing submission confirmation.'}
          </p>
          <PrimaryButton href={APP_ROUTES.driver.onboarding} variant="driver" size="lg">
            Upload &amp; Submit Documents
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  const isApproved = data.applicationStatus === 'APPROVED';

  const items: TimelineItem[] = [
    {
      id: 'submitted',
      title: 'Profile submitted',
      description: `Submitted on ${formatSubmittedTimestamp(data.submittedAt)}`,
      state: 'done',
    },
    {
      id: 'review',
      title: 'Under review',
      description: "We'll check your details and documents.",
      state: isApproved ? 'done' : 'active-blue',
    },
    {
      id: 'complete',
      title: 'Verification complete',
      description: "We'll notify you once it's approved.",
      state: isApproved ? 'done' : 'pending',
    },
    {
      id: 'drive',
      title: 'Start driving',
      description:
        data.driverType === 'AGENCY'
          ? 'After driver verification and agency membership approval, you can start accepting trips.'
          : 'After approval, you can start accepting trips.',
      state: 'pending',
    },
  ];

  return (
    <OnboardingShell maxWidth="sm">
      <div className={styles.stack}>
        <div className={styles.heroBanner}>
          <Image
            src="/images/driver/driver-submitted-hero.png"
            alt="Driver celebrating application submission"
            width={640}
            height={400}
            priority
            className={styles.submittedHeroImg}
          />

          <div>
            <h1 className={styles.heading}>Application Submitted!</h1>
            <p className={styles.subtitle}>
              Your driver profile has been sent for verification.
            </p>
          </div>
        </div>

        <StatusTimeline items={items} />

        <div className={styles.infoCard}>
          <span className={styles.infoIcon} aria-hidden="true">
            <Bell size={18} />
          </span>
          <div>
            <p className={styles.infoTitle}>We&apos;ll notify you</p>
            <p className={styles.infoBody}>
              You&apos;ll get a notification in this app once your verification is
              complete.
            </p>
          </div>
        </div>

        <div className={styles.actionsStack}>
          <PrimaryButton
            href={APP_ROUTES.driver.status}
            variant="driver"
            size="lg"
            fullWidth
          >
            View Application Status
          </PrimaryButton>

          {data.driverType === 'AGENCY' ? (
            <SecondaryButton
              href={APP_ROUTES.driver.agencyStatus}
              size="lg"
              fullWidth
            >
              View Agency Membership Status
            </SecondaryButton>
          ) : null}

          <SecondaryButton href={APP_ROUTES.home} size="lg" fullWidth>
            <Home size={17} aria-hidden="true" />
            <span>Go to Home</span>
          </SecondaryButton>
        </div>
      </div>
    </OnboardingShell>
  );
}

