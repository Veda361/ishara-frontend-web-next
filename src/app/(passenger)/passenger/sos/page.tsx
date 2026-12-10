import type { Metadata } from 'next';
import { PassengerSosActiveScreen } from '@/features/passenger/screens/PassengerSosActiveScreen';

export const metadata: Metadata = {
  title: 'SOS Active | ISHAARA Student',
  description:
    'Live emergency tracking interface, timeline, and safety status confirmation.',
};

export default function PassengerSosPage() {
  return <PassengerSosActiveScreen />;
}

