'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { AgencySelectionStep } from '@/features/driver-onboarding/screens/AgencySelectionStep';
import { BasicDetailsStep } from '@/features/driver-onboarding/screens/BasicDetailsStep';
import { DriverDetailsStep } from '@/features/driver-onboarding/screens/DriverDetailsStep';
import { DriverTypeStep } from '@/features/driver-onboarding/screens/DriverTypeStep';
import { ReviewDetailsStep } from '@/features/driver-onboarding/screens/ReviewDetailsStep';

export function DriverOnboardingFlow() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data, hydrated, goToStep } = useDriverOnboarding();

  // If application is already submitted (and user isn't correcting ACTION_REQUIRED/REJECTED),
  // direct them to their live status view rather than re-submitting accidentally.
  useEffect(() => {
    if (!hydrated || !guard.authorized) return;
    if (
      data.applicationStatus === 'SUBMITTED' ||
      data.applicationStatus === 'UNDER_REVIEW' ||
      data.applicationStatus === 'APPROVED'
    ) {
      router.replace(APP_ROUTES.driver.status);
    }
  }, [hydrated, guard.authorized, data.applicationStatus, router]);

  if (!guard.authorized) {
    return (
      <AuthRouteGate
        guard={guard}
        targetName="Driver & Conductor Onboarding"
      />
    );
  }

  if (!hydrated) {
    return (
      <OnboardingShell>
        <LoadingState
          label="Restoring onboarding draft..."
          description="Loading your saved progress"
        />
      </OnboardingShell>
    );
  }

  // Guard against stale AGENCY_SELECTION step when driver switched to INDIVIDUAL
  if (
    data.currentStep === 'AGENCY_SELECTION' &&
    data.driverType === 'INDIVIDUAL'
  ) {
    goToStep('REVIEW');
    return null;
  }

  switch (data.currentStep) {
    case 'BASIC_DETAILS':
      return <BasicDetailsStep />;
    case 'DRIVER_TYPE':
      return <DriverTypeStep />;
    case 'DETAILS_DOCUMENTS':
      return <DriverDetailsStep />;
    case 'AGENCY_SELECTION':
      return <AgencySelectionStep />;
    case 'REVIEW':
      return <ReviewDetailsStep />;
    default:
      return <BasicDetailsStep />;
  }
}

