import type { Metadata } from 'next';
import { DriverEarningsScreen } from '@/features/driver-ops/screens/DriverEarningsScreen';

export const metadata: Metadata = {
  title: 'Earnings | ISHAARA Driver',
  description:
    'Track earnings overview, interactive charts, breakdown analytics, and CSV report export.',
};

export default function DriverEarningsPage() {
  return <DriverEarningsScreen />;
}

