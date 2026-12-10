import type { Metadata } from 'next';
import { StudentProfileScreen } from '@/features/passenger/screens/StudentProfileScreen';

export const metadata: Metadata = {
  title: 'Student Profile | ISHAARA Student',
  description:
    'Manage your student profile, wallet summary, and campus commute preferences.',
};

export default function PassengerProfilePage() {
  return <StudentProfileScreen />;
}

