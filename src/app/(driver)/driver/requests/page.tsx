import type { Metadata } from 'next';
import { PassengerRequestsScreen } from '@/features/driver-ops/screens/PassengerRequestsScreen';

export const metadata: Metadata = {
  title: 'Passenger Requests | ISHAARA Driver',
  description:
    'Review, filter, accept, or decline incoming campus ride requests.',
};

export default function DriverRequestsPage() {
  return <PassengerRequestsScreen />;
}

