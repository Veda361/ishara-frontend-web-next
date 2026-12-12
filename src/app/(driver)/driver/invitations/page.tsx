import type { Metadata } from 'next';
import { AgencyInvitationScreen } from '@/features/driver-onboarding/screens/AgencyInvitationScreen';

export const metadata: Metadata = {
  title: 'Agency Driver Invitation',
  description:
    'Validate and accept or decline a transport agency invitation token.',
};

export default function DriverInvitationsPage() {
  return <AgencyInvitationScreen />;
}

