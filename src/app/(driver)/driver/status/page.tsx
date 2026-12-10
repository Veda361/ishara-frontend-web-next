import type { Metadata } from 'next';
import { ApplicationStatusScreen } from '@/features/driver-onboarding/screens/ApplicationStatusScreen';

export const metadata: Metadata = {
  title: 'Application Status',
  description: 'Track your ISHAARA driver verification and agency membership status.',
};

export default function DriverStatusPage() {
  return <ApplicationStatusScreen />;
}

