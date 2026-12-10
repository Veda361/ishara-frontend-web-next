import type { Metadata } from 'next';
import { TripReadyScreen } from '@/features/trips/screens/TripReadyScreen';

export const metadata: Metadata = {
  title: 'Trip Ready — Route Navigation',
  description: 'Review your created trip route preview and start navigation to pickup.',
};

interface TripReadyPageProps {
  params: Promise<{ tripId: string }>;
}

export default async function DriverTripReadyPage({
  params,
}: TripReadyPageProps) {
  const { tripId } = await params;
  return <TripReadyScreen tripId={tripId} />;
}

