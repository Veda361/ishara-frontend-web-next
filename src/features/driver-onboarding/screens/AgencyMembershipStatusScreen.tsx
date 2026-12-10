'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Headphones,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { AgencyCard } from '@/features/driver-onboarding/components/AgencyCard';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  StatusTimeline,
  type TimelineItem,
} from '@/features/driver-onboarding/components/StatusTimeline';
import { DEMO_TRANSIT_AGENCIES } from '@/features/driver-onboarding/constants';
import {
  canAccessDriverReadiness,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import type { AgencyMembershipStatus } from '@/features/driver-onboarding/types';
import styles from './StatusScreens.module.css';

function formatDate(iso?: string): string {
  if (!iso) return 'Recently requested';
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

export function AgencyMembershipStatusScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const {
    data,
    requestAgencyReapply,
    setQaAgencyMembershipStatus,
  } = useDriverOnboarding();

  const [supportOpen, setSupportOpen] = useState(false);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Agency Membership Status" />
    );
  }

  // Never force Individual drivers into agency membership
  if (data.driverType === 'INDIVIDUAL') {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={styles.heroBanner}>
          <h1 className={styles.heading}>Individual Driver Account</h1>
          <p className={styles.subtitle}>
            Individual drivers operate independently and do not require transport
            agency membership.
          </p>
          <PrimaryButton href={APP_ROUTES.driver.status} variant="driver" size="lg">
            View Driver Verification Status
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  const agency =
    DEMO_TRANSIT_AGENCIES.find(
      (a) => a.id === data.agencySelection?.agencyId,
    ) ?? {
      id: data.agencySelection?.agencyId ?? 'selected-agency',
      name: data.agencySelection?.agencyName ?? 'Selected Bus Agency',
      location: data.agencySelection?.agencyLocation ?? 'Location pending',
      accentColor: 'red' as const,
      iconKind: 'bus' as const,
      fleetCountLabel: data.agencySelection?.fleetCountLabel,
      routesCountLabel: data.agencySelection?.routesCountLabel,
      isDemoFixture: true,
    };

  const membershipStatus = data.agencyMembershipStatus;
  const readyForReadiness = canAccessDriverReadiness(data);

  const handleChooseAnotherAgency = () => {
    requestAgencyReapply();
    router.push(APP_ROUTES.driver.onboarding);
  };

  const timelineItems: TimelineItem[] = [
    {
      id: 'req',
      title: 'Request Submitted',
      description: 'You have requested to join this agency.',
      timestamp: formatDate(data.agencySelection?.requestedAt),
      state: 'done',
    },
    {
      id: 'review',
      title: 'Under Review',
      description: 'The agency is reviewing your documents and details.',
      state:
        membershipStatus === 'PENDING'
          ? 'active-amber'
          : membershipStatus === 'NOT_JOINED'
            ? 'pending'
            : 'done',
    },
    {
      id: 'approved',
      title: 'Approved',
      description:
        membershipStatus === 'APPROVED'
          ? `Approved on ${formatDate(data.agencySelection?.approvedAt)}`
          : "You'll get a notification once approved.",
      state: membershipStatus === 'APPROVED' ? 'done' : 'pending',
    },
    {
      id: 'rejected',
      title: 'Rejected',
      description:
        membershipStatus === 'REJECTED'
          ? data.agencySelection?.rejectionReason ??
            'Your request was declined by the agency.'
          : "You'll be notified if your request is rejected.",
      state: membershipStatus === 'REJECTED' ? 'error' : 'pending',
    },
  ];

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          title="Agency Membership"
          onBack={() => router.push(APP_ROUTES.driver.status)}
          backLabel="Back to Application Status"
        />
      }
    >
      <div className={styles.stack}>
        <div className={styles.statusHeroRow}>
          <div>
            {membershipStatus === 'APPROVED' ? (
              <span className={styles.badgeApproved}>APPROVED</span>
            ) : membershipStatus === 'REJECTED' ? (
              <span className={styles.badgeRejected}>REJECTED</span>
            ) : (
              <span className={styles.badgePending}>PENDING</span>
            )}

            <h1 className={styles.heading}>
              {membershipStatus === 'APPROVED'
                ? 'Membership Approved'
                : membershipStatus === 'REJECTED'
                  ? 'Membership Rejected'
                  : 'Membership Pending'}
            </h1>
            <p className={styles.subtitle}>
              {membershipStatus === 'APPROVED'
                ? `You are an approved driver with ${agency.name}.`
                : membershipStatus === 'REJECTED'
                  ? `Your request to join ${agency.name} was declined.`
                  : `Your request to join ${agency.name} is under review by the agency. We'll notify you once it's approved.`}
            </p>
          </div>

          <Image
            src="/images/driver/driver-agency-pending.png"
            alt="Driver agency membership status illustration"
            width={150}
            height={160}
            priority
            className={styles.statusHeroImg}
          />
        </div>

        <AgencyCard agency={agency} selectable={false} />

        {membershipStatus === 'APPROVED' ? (
          <div className={styles.summaryCard}>
            <div className={styles.summaryLeft}>
              <span className={styles.summaryIconCircle} aria-hidden="true">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <p className={styles.summaryLabel}>Agency Assignment</p>
                <p className={styles.summaryValue}>
                  {data.agencySelection?.assignedVehicleLabel ??
                    'Vehicle assignment pending dispatch'}
                </p>
                <p className={styles.summarySub}>
                  {data.agencySelection?.assignedRouteLabel ??
                    'Route assignment provided by agency'}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {membershipStatus === 'REJECTED' ? (
          <ErrorMessage
            message={
              data.agencySelection?.rejectionReason ??
              'Agency membership was rejected. You may correct details or request another agency.'
            }
          />
        ) : null}

        <StatusTimeline items={timelineItems} boxed />

        <div className={styles.infoCard}>
          <span className={styles.infoIcon} aria-hidden="true">
            <FileText size={18} />
          </span>
          <div>
            <p className={styles.infoTitle}>What happens next?</p>
            <p className={styles.infoBody}>
              {membershipStatus === 'APPROVED'
                ? data.applicationStatus === 'APPROVED'
                  ? 'Both your driver verification and agency membership are approved. Proceed to Readiness Checks.'
                  : 'Your agency membership is approved! Complete your ISHAARA driver verification review to unlock driving.'
                : 'The agency will verify your profile, driving license, and documents independently of ISHAARA verification.'}
            </p>
          </div>
        </div>

        <div className={styles.actionsStack}>
          {readyForReadiness ? (
            <PrimaryButton
              href={APP_ROUTES.driver.readiness}
              variant="driver"
              size="lg"
              fullWidth
            >
              <span>Continue to Readiness Checks</span>
              <ArrowRight size={18} aria-hidden="true" />
            </PrimaryButton>
          ) : membershipStatus === 'APPROVED' ? (
            <PrimaryButton
              href={APP_ROUTES.driver.status}
              variant="driver"
              size="lg"
              fullWidth
            >
              <span>Check Driver Verification Status</span>
              <ArrowRight size={18} aria-hidden="true" />
            </PrimaryButton>
          ) : null}

          {membershipStatus === 'REJECTED' ? (
            <PrimaryButton
              variant="driver"
              size="lg"
              fullWidth
              onClick={handleChooseAnotherAgency}
            >
              Choose Another Agency / Request Again
            </PrimaryButton>
          ) : null}

          <SecondaryButton
            size="lg"
            fullWidth
            onClick={() => setSupportOpen((prev) => !prev)}
          >
            <Headphones size={17} aria-hidden="true" />
            <span>Contact Support</span>
          </SecondaryButton>

          {supportOpen ? (
            <div className={styles.infoCard} role="status">
              <div>
                <p className={styles.infoTitle}>Agency Support Placeholder</p>
                <p className={styles.infoBody}>
                  Contact your agency coordinator or ISHAARA Driver Support once
                  live support endpoints are connected.
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className={styles.qaBar}>
          <p className={styles.qaTitle}>
            Development QA Simulator — Agency Membership State
          </p>
          <div className={styles.qaRow}>
            {(['PENDING', 'APPROVED', 'REJECTED'] as AgencyMembershipStatus[]).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setQaAgencyMembershipStatus(st)}
                  className={
                    membershipStatus === st ? styles.qaBtnActive : styles.qaBtn
                  }
                >
                  {st}
                </button>
              ),
            )}
          </div>
        </div>
      </div>
    </OnboardingShell>
  );
}

