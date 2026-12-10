import type { Metadata } from 'next';
import { DriverSettingsScreen } from '@/features/driver-ops/screens/DriverProfileSubScreens';

export const metadata: Metadata = {
  title: 'Settings | ISHAARA Driver',
  description: 'Configure driver availability and operational preferences.',
};

export default function DriverSettingsPage() {
  return <DriverSettingsScreen />;
}

