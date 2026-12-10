'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Bus,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  IdCard,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  canAccessDriverReadiness,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import styles from './StatusScreens.module.css';

export function DriverReadinessScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data, confirmReadiness } = useDriverOnboarding();

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Readiness" />;
  }

  // Enforce independent gate: both driver verification AND agency membership (for AGENCY) must be APPROVED
  if (!canAccessDriverReadiness(data)) {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={styles.heroBanner}>
          <span className={styles.badgePending}>VERIFICATION GATE</span>
          <h1 className={styles.heading}>Readiness Locked Until Approved</h1>
          <p className={styles.subtitle}>
            {data.applicationStatus !== 'APPROVED'
              ? 'Your ISHAARA driver verification must be approved before readiness checks.'
              : 'Your agency membership must be approved by the selected agency before starting trips.'}
          </p>
          <PrimaryButton
            href={
              data.driverType === 'AGENCY' &&
              data.applicationStatus === 'APPROVED'
                ? APP_ROUTES.driver.agencyStatus
                : APP_ROUTES.driver.status
            }
            variant="driver"
            size="lg"
          >
            View Current Approval Status
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  const isAgency = data.driverType === 'AGENCY';

  const checks = [
    {
      id: 'profile',
      icon: FileText,
      title: 'Profile Verification',
      subtitle: 'Your basic details are verified',
    },
    {
      id: 'license',
      icon: IdCard,
      title: 'Driving License',
      subtitle: `${data.drivingDetails.drivingLicenseNumber || 'Licence'} verified and valid`,
    },
    isAgency
      ? {
          id: 'agency',
          icon: Building2,
          title: 'Agency Membership',
          subtitle: data.agencySelection?.agencyName ?? 'Approved agency',
        }
      : {
          id: 'vehicle-docs',
          icon: ShieldCheck,
          title: 'Personal RC & Insurance',
          subtitle: `${data.individualVehicleDetails.rcNumber} · Verified`,
        },
    {
      id: 'vehicle',
      icon: Bus,
      title: isAgency ? 'Assigned Vehicle' : 'Personal Vehicle',
      subtitle: isAgency
        ? data.agencySelection?.assignedVehicleLabel ?? 'Bus · Assigned by agency'
        : `${data.individualVehicleDetails.vehicleModel} · ${data.individualVehicleDetails.registrationNumber}`,
    },
    {
      id: 'readiness',
      icon: ClipboardCheck,
      title: 'Trip & Safety Readiness',
      subtitle: 'Operational checks confirmed',
    },
  ];

  const handleStartDriving = () => {
    confirmReadiness();
    router.push(APP_ROUTES.driver.dashboard);
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          title="Driver Readiness"
          onBack={() => router.push(APP_ROUTES.driver.status)}
          backLabel="Back to Status"
        />
      }
    >
      <div className={styles.stack}>
        <div className={styles.statusHeroRow}>
          <div>
            <span className={styles.badgeApproved}>Ready to Drive</span>
            <h1 className={styles.heading}>You&apos;re All Set!</h1>
            <p className={styles.subtitle}>
              {isAgency
                ? 'Your profile, documents and agency membership are verified. You can now start accepting trips.'
                : 'Your profile, documents and personal vehicle details are verified. You can now operate independent trips.'}
            </p>
          </div>

          <Image
            src="/images/driver/driver-thumbsup.png"
            alt="Driver ready to drive"
            width={140}
            height={130}
            priority
            className={styles.statusHeroImg}
          />
        </div>

        <div className={styles.summaryCard}>
          <div>
            <p className={styles.summaryLabel}>Readiness Checklist</p>
            <p className={styles.summarySub}>
              Make sure everything is complete before you start driving.
            </p>
          </div>
        </div>

        <ul className={styles.readinessList}>
          {checks.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id} className={styles.readinessItem}>
                <div className={styles.readinessLeft}>
                  <span className={styles.infoIcon} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div>
                    <p className={styles.infoTitle}>{item.title}</p>
                    <p className={styles.infoBody}>{item.subtitle}</p>
                  </div>
                </div>
                <span className={styles.readinessPill}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Ready</span>
                </span>
              </li>
            );
          })}
        </ul>

        <PrimaryButton
          variant="driver"
          size="lg"
          fullWidth
          onClick={handleStartDriving}
        >
          <Play size={17} aria-hidden="true" />
          <span>Start Driving</span>
        </PrimaryButton>
      </div>
    </OnboardingShell>
  );
}

