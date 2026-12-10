import type { Metadata } from 'next';
import { DriverSosScreen } from '@/features/driver-ops/screens/DriverSosScreen';

export const metadata: Metadata = {
  title: 'Driver SOS Emergency | ISHAARA Driver',
  description:
    'Emergency hold-to-trigger SOS prototype, location preview, dialer confirmations, and trusted contacts.',
};

export default function DriverSosPage() {
  return <DriverSosScreen />;
}

