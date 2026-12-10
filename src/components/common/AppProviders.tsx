'use client';

import { AnimationProvider } from '@/components/animations/AnimationProvider';
import { AuthSessionProvider } from '@/features/auth/hooks/useAuthSession';
import { DriverOnboardingProvider } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { DriverOpsProvider } from '@/features/driver-ops/hooks/useDriverOps';
import { PassengerProvider } from '@/features/passenger/hooks/usePassenger';
import { TripsProvider } from '@/features/trips/hooks/useTripCreation';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AnimationProvider>
      <AuthSessionProvider>
        <DriverOnboardingProvider>
          <TripsProvider>
            <DriverOpsProvider>
              <PassengerProvider>{children}</PassengerProvider>
            </DriverOpsProvider>
          </TripsProvider>
        </DriverOnboardingProvider>
      </AuthSessionProvider>
    </AnimationProvider>
  );
}
