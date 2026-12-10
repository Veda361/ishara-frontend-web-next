import type { Metadata } from 'next';
import { DriverDashboardView } from '@/features/driver/dashboard/DriverDashboardView';

export const metadata: Metadata = {
  title: 'Driver & Conductor Portal',
  description:
    'Role-guarded portal for the ISHAARA driver onboarding, trip navigation, and dispatch dashboard.',
};

export default function DriverPortalPage() {
  return <DriverDashboardView />;
}
