import type { Metadata } from 'next';
import { DriverHistoryScreen } from '@/features/driver-ops/screens/DriverProfileSubScreens';

export const metadata: Metadata = {
  title: 'Trip History | ISHAARA Driver',
  description: 'Review voice-created trips, accepted rides, and completed log.',
};

export default function DriverHistoryPage() {
  return <DriverHistoryScreen />;
}

