import type { Metadata } from 'next';
import { FareDetailsScreen } from '@/features/passenger/screens/FareDetailsScreen';

export const metadata: Metadata = {
  title: 'Fare Details | ISHAARA Student',
  description:
    'Inspect authoritative fare breakdown before proceeding to payment.',
};

export default async function PassengerBookingFarePage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <FareDetailsScreen bookingId={bookingId} />;
}

