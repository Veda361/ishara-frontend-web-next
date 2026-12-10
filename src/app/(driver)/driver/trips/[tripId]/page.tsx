import type { Metadata } from 'next';
import { TripDetailsScreen } from '@/features/trips/screens/TripDetailsScreen';

export const metadata: Metadata = {
  title: 'Trip Details',
  description: 'Detailed summary of your ISHAARA driver trip.',
};

interface TripDetailsPageProps {
  params: Promise<{ tripId: string }>;
}

export default async function DriverTripDetailsPage({
  params,
}: TripDetailsPageProps) {
  const { tripId } = await params;
  return <TripDetailsScreen tripId={tripId} />;
}

