import type { Metadata } from 'next';
import { RideRequestDetailsScreen } from '@/features/driver-ops/screens/RideRequestDetailsScreen';

export const metadata: Metadata = {
  title: 'Ride Request Details | ISHAARA Driver',
  description:
    'Inspect student details, pickup/drop route preview, and accept or decline the ride request.',
};

export default async function DriverRequestDetailsPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  return <RideRequestDetailsScreen requestId={requestId} />;
}

