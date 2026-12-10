import type { Metadata } from 'next';
import { ApplicationSubmittedScreen } from '@/features/driver-onboarding/screens/ApplicationSubmittedScreen';

export const metadata: Metadata = {
  title: 'Application Submitted',
  description: 'Your ISHAARA driver verification application has been submitted.',
};

export default function DriverSubmittedPage() {
  return <ApplicationSubmittedScreen />;
}

