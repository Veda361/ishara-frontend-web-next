import type { Metadata } from 'next';
import { SessionRestorationScreen } from '@/features/driver-onboarding/screens/SessionRestorationScreen';

export const metadata: Metadata = {
  title: 'Restoring Your Session',
  description: 'Restoring your ISHAARA driver profile and onboarding progress.',
};

export default function DriverRestoringPage() {
  return <SessionRestorationScreen />;
}

