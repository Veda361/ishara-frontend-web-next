import type { Metadata } from 'next';
import { PassengerSupportScreen } from '@/features/passenger/screens/PassengerProfileSubScreens';

export const metadata: Metadata = {
  title: 'Help & Support | ISHAARA Student',
  description: 'Campus commute FAQs and safety support ticket reporting.',
};

export default function PassengerSupportPage() {
  return <PassengerSupportScreen />;
}

