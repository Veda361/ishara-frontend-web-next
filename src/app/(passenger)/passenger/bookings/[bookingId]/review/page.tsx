import type { Metadata } from 'next';
import { RideReviewScreen } from '@/features/passenger/screens/RideReviewScreen';

export const metadata: Metadata = {
  title: 'Rate Your Ride | ISHAARA Student',
  description:
    'Rate your driver and share campus shuttle trip feedback.',
};

export default async function PassengerBookingReviewPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <RideReviewScreen bookingId={bookingId} />;
}

