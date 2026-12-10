import type { Metadata } from 'next';
import { RideResultsScreen } from '@/features/passenger/screens/RideResultsScreen';

export const metadata: Metadata = {
  title: 'Available Rides | ISHAARA Student',
  description:
    'Compare campus shuttles, filter by price or arrival time, and request rides.',
};

export default function PassengerResultsPage() {
  return <RideResultsScreen />;
}

