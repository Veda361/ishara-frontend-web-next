import type { Metadata } from 'next';
import { NavigationPreviewScreen } from '@/features/trips/screens/NavigationPreviewScreen';

export const metadata: Metadata = {
  title: 'Active Journey Navigation',
  description: 'Live driver navigation, GPS quality telemetry, and route preview for ISHAARA.',
};

interface TripNavigatePageProps {
  params: Promise<{ tripId: string }>;
}

export default async function DriverTripNavigatePage({
  params,
}: TripNavigatePageProps) {
  const { tripId } = await params;
  return <NavigationPreviewScreen tripId={tripId} />;
}

