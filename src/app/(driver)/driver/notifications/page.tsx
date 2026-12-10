import type { Metadata } from 'next';
import { DriverNotificationsScreen } from '@/features/driver-ops/screens/DriverNotificationsScreen';

export const metadata: Metadata = {
  title: 'Notifications | ISHAARA Driver',
  description:
    'Filter and manage ride, passenger, earnings, agency, and safety notifications.',
};

export default function DriverNotificationsPage() {
  return <DriverNotificationsScreen />;
}

