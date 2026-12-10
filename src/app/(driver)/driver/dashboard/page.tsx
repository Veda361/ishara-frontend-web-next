import type { Metadata } from 'next';
import { DriverDashboardView } from '@/features/driver/dashboard/DriverDashboardView';

export const metadata: Metadata = {
  title: 'Driver & Conductor Dashboard',
  description:
    'Role-guarded placeholder for the ISHAARA Driver & Conductor operations dashboard.',
};

export default function DriverDashboardPage() {
  return <DriverDashboardView />;
}

