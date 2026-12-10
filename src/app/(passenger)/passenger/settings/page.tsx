import type { Metadata } from 'next';
import { PassengerSettingsScreen } from '@/features/passenger/screens/PassengerProfileSubScreens';

export const metadata: Metadata = {
  title: 'Settings | ISHAARA Student',
  description: 'Configure passenger app notifications and language.',
};

export default function PassengerSettingsPage() {
  return <PassengerSettingsScreen />;
}

