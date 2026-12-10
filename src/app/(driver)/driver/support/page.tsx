import type { Metadata } from 'next';
import { DriverSupportScreen } from '@/features/driver-ops/screens/DriverProfileSubScreens';

export const metadata: Metadata = {
  title: 'Help & Support | ISHAARA Driver',
  description: 'FAQs and frontend issue reporting support preview.',
};

export default function DriverSupportPage() {
  return <DriverSupportScreen />;
}

