import type { Metadata } from 'next';
import { PassengerNotificationsScreen } from '@/features/passenger/screens/PassengerNotificationsScreen';

export const metadata: Metadata = {
  title: 'Notifications | ISHAARA Student',
  description: 'Manage ride updates, account alerts, and system notifications.',
};

export default function PassengerNotificationsPage() {
  return <PassengerNotificationsScreen />;
}

