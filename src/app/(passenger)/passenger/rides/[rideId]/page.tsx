import type { Metadata } from 'next';
import { RideDetailsScreen } from '@/features/passenger/screens/RideDetailsScreen';

export const metadata: Metadata = {
  title: 'Ride Details | ISHAARA Student',
  description:
    'Inspect vehicle photos, seats available, route stops, and request this ride.',
};

export default async function PassengerRideDetailsPage({
  params,
}: {
  params: Promise<{ rideId: string }>;
}) {
  const { rideId } = await params;
  return <RideDetailsScreen rideId={rideId} />;
}

