import type { Metadata } from 'next';
import { DriverReadinessScreen } from '@/features/driver-onboarding/screens/DriverReadinessScreen';

export const metadata: Metadata = {
  title: 'Driver Readiness',
  description: 'Confirm your driver readiness checklist before starting campus trips.',
};

export default function DriverReadinessPage() {
  return <DriverReadinessScreen />;
}

