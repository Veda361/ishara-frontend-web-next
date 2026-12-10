import type { Metadata } from 'next';
import { PaymentSuccessScreen } from '@/features/passenger/screens/PaymentSuccessScreen';

export const metadata: Metadata = {
  title: 'Payment Confirmed | ISHAARA Student',
  description:
    'Digital booking pass and verified transaction receipt.',
};

export default async function PassengerBookingSuccessPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <PaymentSuccessScreen bookingId={bookingId} />;
}

