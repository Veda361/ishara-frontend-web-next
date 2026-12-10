import type { Metadata } from 'next';
import { RideSearchScreen } from '@/features/passenger/screens/RideSearchScreen';

export const metadata: Metadata = {
  title: 'Search Rides | ISHAARA Student',
  description:
    'Search pickup stops, destinations, dates, and departure times for campus shuttles.',
};

export default function PassengerSearchPage() {
  return <RideSearchScreen />;
}

