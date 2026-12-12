import type { Metadata } from 'next';
import { AgencyInvitationScreen } from '@/features/driver-onboarding/screens/AgencyInvitationScreen';

export const metadata: Metadata = {
  title: 'Accept Agency Invitation',
  description:
    'Inspect your transport agency invitation and link your driver profile securely.',
};

interface DriverInvitationTokenPageProps {
  params: Promise<{ token: string }>;
}

export default async function DriverInvitationTokenPage({
  params,
}: DriverInvitationTokenPageProps) {
  const { token } = await params;
  return <AgencyInvitationScreen initialToken={decodeURIComponent(token)} />;
}

