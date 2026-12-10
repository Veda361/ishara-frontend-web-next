import type { Metadata } from 'next';
import { DriverVehicleScreen } from '@/features/driver-ops/screens/DriverProfileSubScreens';

export const metadata: Metadata = {
  title: 'Vehicle Details | ISHAARA Driver',
  description: 'View personal or agency-assigned vehicle details.',
};

export default function DriverVehiclePage() {
  return <DriverVehicleScreen />;
}

