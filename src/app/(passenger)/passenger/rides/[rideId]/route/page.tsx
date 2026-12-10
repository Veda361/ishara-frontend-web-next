import type { Metadata } from 'next';
import { RouteStopsScreen } from '@/features/passenger/screens/RouteStopsScreen';

export const metadata: Metadata = {
  title: 'Route & Stops | ISHAARA Student',
  description:
    'Explore full shuttle route stops, boarding schedule, and map overview.',
};

export default async function PassengerRideRoutePage({
  params,
}: {
  params: Promise<{ rideId: string }>;
}) {
  const { rideId } = await params;
  return <RouteStopsScreen rideId={rideId} />;
}

