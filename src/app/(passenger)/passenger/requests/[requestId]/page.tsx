import type { Metadata } from 'next';
import { RequestStatusScreen } from '@/features/passenger/screens/RequestStatusScreen';

export const metadata: Metadata = {
  title: 'Request Status | ISHAARA Student',
  description:
    'Track ride request confirmation and driver acceptance status.',
};

export default async function PassengerRequestStatusPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  return <RequestStatusScreen requestId={requestId} />;
}

