'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  Headphones,
  Home,
  RefreshCw,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  StatusTimeline,
  type TimelineItem,
} from '@/features/driver-onboarding/components/StatusTimeline';
import {
  canAccessDriverReadiness,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import type {
  AgencyMembershipStatus,
  DriverVerificationStatus,
} from '@/features/driver-onboarding/types';
import styles from './StatusScreens.module.css';

function formatDate(iso: string | null): string {
  if (!iso) return 'Not submitted yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusDisplay(status: DriverVerificationStatus) {
  switch (status) {
    case 'APPROVED':
      return {
        label: 'Approved',
        heading: 'Verification Approved',
        description:
          'Your driver profile, licence, and verification documents are approved.',
        badgeClass: styles.badgeApproved,
      };
    case 'REJECTED':
      return {
        label: 'Rejected',
        heading: 'Verification Rejected',
        description:
          'Your driver application was not approved. Review the reason below and correct your details.',
        badgeClass: styles.badgeRejected,
      };
    case 'ACTION_REQUIRED':
      return {
        label: 'Action Required',
        heading: 'Action Required',
        description:
          'Additional clarification or a clearer document upload is required before approval.',
        badgeClass: styles.badgePending,
      };
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
      return {
        label: 'Under Review',
        heading: 'Under Review',
        description:
          'We are checking your details and documents.',
        badgeClass: styles.badgeBlue,
      };
    default:
      return {
        label: 'Draft',
        heading: 'Draft Not Submitted',
        description: 'Complete onboarding and submit your application first.',
        badgeClass: styles.badgePending,
      };
  }
}

export function ApplicationStatusScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const {
    data,
    goToStep,
    setQaVerificationStatus,
    setQaAgencyMembershipStatus,
  } = useDriverOnboarding();

  const [refreshing, setRefreshing] = useState(false);
  const [supportVisible, setSupportVisible] = useState(false);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Application Status" />;
  }

  const display = getStatusDisplay(data.applicationStatus);
  const readyForReadiness = canAccessDriverReadiness(data);
  const isRejectedOrAction =
    data.applicationStatus === 'REJECTED' ||
    data.applicationStatus === 'ACTION_REQUIRED';

  const handleRefresh = async () => {
    setRefreshing(true);
    await driverOnboardingService.checkVerificationStatus(data);
    setRefreshing(false);
  };

  const handleCorrectAndResubmit = () => {
    setQaVerificationStatus('DRAFT', null);
    goToStep('DETAILS_DOCUMENTS');
    router.push(APP_ROUTES.driver.onboarding);
  };

  const timelineItems: TimelineItem[] = [
    {
      id: 'submitted',
      title: 'Profile Submitted',
      description: 'Your details have been submitted successfully.',
      timestamp: formatDate(data.submittedAt),
      state: 'done',
      highlightCard: true,
    },
    {
      id: 'docs',
      title: 'Documents Under Review',
      description: 'We are verifying your driving license and other details.',
      state:
        data.applicationStatus === 'APPROVED'
          ? 'done'
          : isRejectedOrAction
            ? 'error'
            : 'active-blue',
      highlightCard: true,
    },
    {
      id: 'progress',
      title: 'Verification in Progress',
      description: 'Our team is reviewing your information.',
      state: data.applicationStatus === 'APPROVED' ? 'done' : 'pending',
      highlightCard: true,
    },
    {
      id: 'approval',
      title: isRejectedOrAction ? display.label : 'Approval Pending',
      description: isRejectedOrAction
        ? data.verificationRejectionReason ??
          'Please update your documents and resubmit.'
        : "You'll get a notification once approved.",
      state:
        data.applicationStatus === 'APPROVED'
          ? 'done'
          : isRejectedOrAction
            ? 'error'
            : 'pending',
      highlightCard: true,
    },
    {
      id: 'ready',
      title: 'Ready to Drive',
      description:
        data.driverType === 'AGENCY'
          ? 'Requires both driver verification and agency membership approval.'
          : 'After approval, you can start accepting trips.',
      state: readyForReadiness ? 'done' : 'pending',
      highlightCard: true,
    },
  ];

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          title="Application Status"
          onBack={() => router.push(APP_ROUTES.home)}
          backLabel="Back to Home"
          rightSlot={
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className={styles.qaBtn}
              aria-label="Refresh application status"
            >
              <RefreshCw
                size={15}
                style={{
                  animation: refreshing ? 'spin 1s linear infinite' : undefined,
                }}
                aria-hidden="true"
              />
            </button>
          }
        />
      }
    >
      <div className={styles.stack}>
        <div className={styles.statusHeroRow}>
          <div>
            <span className={display.badgeClass}>{display.label}</span>
            <h1 className={styles.heading}>{display.heading}</h1>
            <p className={styles.subtitle}>{display.description}</p>
          </div>

          <Image
            src="/images/driver/driver-thumbsup.png"
            alt="Driver portrait"
            width={140}
            height={130}
            priority
            className={styles.statusHeroImg}
          />
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.summaryLeft}>
            <span className={styles.summaryIconCircle} aria-hidden="true">
              <Clock size={22} />
            </span>
            <div>
              <p className={styles.summaryLabel}>Current Status</p>
              <p className={styles.summaryValue}>{display.label}</p>
              <p className={styles.summarySub}>
                Submitted on {formatDate(data.submittedAt)}
              </p>
            </div>
          </div>

          {data.estimatedReviewTime ? (
            <div className={styles.estBox}>
              <p className={styles.summaryLabel}>Estimated time</p>
              <p className={styles.estValue}>
                <Calendar
                  size={14}
                  style={{ display: 'inline', marginRight: 5 }}
                  aria-hidden="true"
                />
                {data.estimatedReviewTime}
              </p>
            </div>
          ) : null}
        </div>

        {isRejectedOrAction ? (
          <ErrorMessage
            message={
              data.verificationRejectionReason ??
              'Action is required on your submitted details before approval.'
            }
          />
        ) : null}

        {/* Independent Agency Membership Status Card for Agency Drivers */}
        {data.driverType === 'AGENCY' ? (
          <div className={styles.agencySplitCard}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span className={styles.summaryIconCircle} aria-hidden="true">
                <Building2 size={20} />
              </span>
              <div>
                <p className={styles.summaryLabel}>
                  Independent Agency Membership Status
                </p>
                <p className={styles.infoTitle}>
                  {data.agencySelection?.agencyName ?? 'Agency Selected'} ·{' '}
                  {data.agencyMembershipStatus}
                </p>
                <p className={styles.summarySub}>
                  {data.agencyMembershipStatus === 'APPROVED'
                    ? 'Agency approved your membership independently.'
                    : data.agencyMembershipStatus === 'REJECTED'
                      ? 'Agency rejected your membership request. Choose another agency or contact support.'
                      : 'Agency membership is reviewed independently by your selected agency.'}
                </p>
              </div>
            </div>

            <SecondaryButton href={APP_ROUTES.driver.agencyStatus} size="md">
              Agency Status
            </SecondaryButton>
          </div>
        ) : null}

        <StatusTimeline items={timelineItems} />

        <div className={styles.helpCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className={styles.infoIcon} aria-hidden="true">
              <Headphones size={18} />
            </span>
            <div>
              <p className={styles.infoTitle}>Need Help?</p>
              <p className={styles.infoBody}>
                If verification is taking longer than expected, contact our
                support team.
              </p>
            </div>
          </div>

          <SecondaryButton
            size="md"
            onClick={() => setSupportVisible((prev) => !prev)}
          >
            Contact Support
          </SecondaryButton>
        </div>

        {supportVisible ? (
          <div className={styles.infoCard} role="status">
            <div>
              <p className={styles.infoTitle}>Support Channel Placeholder</p>
              <p className={styles.infoBody}>
                Support ticketing and phone escalation will connect to ISHAARA
                Driver Operations in the backend integration phase.
              </p>
            </div>
          </div>
        ) : null}

        <div className={styles.actionsStack}>
          {readyForReadiness ? (
            <PrimaryButton
              href={APP_ROUTES.driver.readiness}
              variant="driver"
              size="lg"
              fullWidth
            >
              <span>Proceed to Readiness Checks</span>
              <ArrowRight size={18} aria-hidden="true" />
            </PrimaryButton>
          ) : data.driverType === 'AGENCY' &&
            data.applicationStatus === 'APPROVED' ? (
            <PrimaryButton
              href={APP_ROUTES.driver.agencyStatus}
              variant="driver"
              size="lg"
              fullWidth
            >
              <span>Check Agency Membership Approval</span>
              <ArrowRight size={18} aria-hidden="true" />
            </PrimaryButton>
          ) : null}

          {isRejectedOrAction ? (
            <PrimaryButton
              variant="driver"
              size="lg"
              fullWidth
              onClick={handleCorrectAndResubmit}
            >
              Correct Information &amp; Resubmit
            </PrimaryButton>
          ) : null}

          <SecondaryButton href={APP_ROUTES.home} size="lg" fullWidth>
            <Home size={17} aria-hidden="true" />
            <span>Go to Home</span>
          </SecondaryButton>
        </div>

        {/* Explicit Development QA Simulator for testing all verification & approval orders */}
        <div className={styles.qaBar}>
          <p className={styles.qaTitle}>
            Development QA Simulator — Driver Verification State
          </p>
          <div className={styles.qaRow}>
            {(
              [
                'UNDER_REVIEW',
                'APPROVED',
                'ACTION_REQUIRED',
                'REJECTED',
              ] as DriverVerificationStatus[]
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setQaVerificationStatus(st)}
                className={
                  data.applicationStatus === st ? styles.qaBtnActive : styles.qaBtn
                }
              >
                {st}
              </button>
            ))}
          </div>

          {data.driverType === 'AGENCY' ? (
            <>
              <p className={styles.qaTitle} style={{ marginTop: 6 }}>
                Independent Agency Membership State
              </p>
              <div className={styles.qaRow}>
                {(
                  ['PENDING', 'APPROVED', 'REJECTED'] as AgencyMembershipStatus[]
                ).map((agSt) => (
                  <button
                    key={agSt}
                    type="button"
                    onClick={() => setQaAgencyMembershipStatus(agSt)}
                    className={
                      data.agencyMembershipStatus === agSt
                        ? styles.qaBtnActive
                        : styles.qaBtn
                    }
                  >
                    AGENCY: {agSt}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </OnboardingShell>
  );
}

