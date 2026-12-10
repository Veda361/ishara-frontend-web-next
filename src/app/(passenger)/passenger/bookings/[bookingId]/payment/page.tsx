import type { Metadata } from 'next';
import { PaymentMethodScreen } from '@/features/passenger/screens/PaymentMethodScreen';

export const metadata: Metadata = {
  title: 'Payment Method | ISHAARA Student',
  description:
    'Select UPI, Wallet, Card, Net Banking, or Cash and verify your ride payment.',
};

export default async function PassengerBookingPaymentPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <PaymentMethodScreen bookingId={bookingId} />;
}

