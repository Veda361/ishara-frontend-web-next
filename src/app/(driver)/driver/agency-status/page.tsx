import type { Metadata } from 'next';
import { AgencyMembershipStatusScreen } from '@/features/driver-onboarding/screens/AgencyMembershipStatusScreen';

export const metadata: Metadata = {
  title: 'Agency Membership Status',
  description: 'Track your ISHAARA transport agency membership approval status.',
};

export default function DriverAgencyStatusPage() {
  return <AgencyMembershipStatusScreen />;
}

