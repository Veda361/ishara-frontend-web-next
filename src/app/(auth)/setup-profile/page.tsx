import type { Metadata } from 'next';
import { SetupProfileView } from '@/features/auth/components/SetupProfileView';

export const metadata: Metadata = {
  title: 'Set Up Your Profile',
  description:
    'Complete your ISHAARA profile and select your Student/Passenger or Driver/Conductor role.',
};

export default function SetupProfilePage() {
  return <SetupProfileView />;
}

