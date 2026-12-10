import type { Metadata } from 'next';
import { PassengerPaymentMethodsScreen } from '@/features/passenger/screens/PassengerProfileSubScreens';

export const metadata: Metadata = {
  title: 'Payment Methods | ISHAARA Student',
  description: 'Inspect campus wallet balance and payment channels.',
};

export default function PassengerPaymentMethodsPage() {
  return <PassengerPaymentMethodsScreen />;
}

