import type { Metadata } from 'next';
import { DriverDocumentsScreen } from '@/features/driver-ops/screens/DriverProfileSubScreens';

export const metadata: Metadata = {
  title: 'My Documents | ISHAARA Driver',
  description: 'Review driving license and document verification status.',
};

export default function DriverDocumentsPage() {
  return <DriverDocumentsScreen />;
}

