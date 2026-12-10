import type { Metadata } from 'next';
import { DriverOnboardingFlow } from '@/features/driver-onboarding/screens/DriverOnboardingFlow';

export const metadata: Metadata = {
  title: 'Driver & Conductor Onboarding',
  description:
    'Complete your Individual or Agency driver onboarding profile, documents, and verification submission.',
};

export default function DriverOnboardingPage() {
  return <DriverOnboardingFlow />;
}
