import type { Metadata } from 'next';
import { DriverProfileScreen } from '@/features/driver-ops/screens/DriverProfileScreen';

export const metadata: Metadata = {
  title: 'Driver Profile | ISHAARA Driver',
  description:
    'Manage online status, driver identity, performance metrics, vehicle details, and account shortcuts.',
};

export default function DriverProfilePage() {
  return <DriverProfileScreen />;
}

