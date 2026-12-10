import type { Metadata } from 'next';
import { NavigationPreviewScreen } from '@/features/trips/screens/NavigationPreviewScreen';

export const metadata: Metadata = {
  title: 'Navigation Preview',
  description: 'Frontend-only pickup navigation preview for your ISHAARA trip.',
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

