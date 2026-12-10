import type { Metadata } from 'next';
import { CreateTripScreen } from '@/features/trips/screens/CreateTripScreen';

export const metadata: Metadata = {
  title: 'Create Trip — Voice Agent',
  description:
    'Create an ISHAARA campus shuttle trip using voice commands or manual entry.',
};

export default function DriverCreateTripPage() {
  return <CreateTripScreen />;
}

