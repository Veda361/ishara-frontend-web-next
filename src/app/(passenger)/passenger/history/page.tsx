import type { Metadata } from 'next';
import { PassengerRideHistoryScreen } from '@/features/passenger/screens/PassengerRideHistoryScreen';

export const metadata: Metadata = {
  title: 'Ride History | ISHAARA Student',
  description: 'Review completed, pending, and cancelled campus shuttle rides.',
};

export default function PassengerHistoryPage() {
  return <PassengerRideHistoryScreen />;
}

