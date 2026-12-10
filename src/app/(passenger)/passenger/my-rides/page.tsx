import type { Metadata } from 'next';
import { MyRidesScreen } from '@/features/passenger/screens/MyRidesScreen';

export const metadata: Metadata = {
  title: 'My Rides | ISHAARA Student',
  description:
    'View upcoming, ongoing, and past campus shuttle bookings.',
};

export default function PassengerMyRidesPage() {
  return <MyRidesScreen />;
}

