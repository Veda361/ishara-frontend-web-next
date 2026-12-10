import type { Metadata } from 'next';
import { StudentProfileSetupScreen } from '@/features/passenger/screens/StudentProfileSetupScreen';

export const metadata: Metadata = {
  title: 'Complete Your Profile | ISHAARA Student',
  description:
    'Set up your campus commute profile to search and book rides with ISHAARA.',
};

export default function PassengerSetupProfilePage() {
  return <StudentProfileSetupScreen />;
}

