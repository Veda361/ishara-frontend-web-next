import type { Metadata } from 'next';
import { PassengerDashboardView } from '@/features/passenger/dashboard/PassengerDashboardView';

export const metadata: Metadata = {
  title: 'Passenger Commute Dashboard',
  description:
    'Role-guarded placeholder for the ISHAARA Student / Passenger commute dashboard.',
};

export default function PassengerDashboardPage() {
  return <PassengerDashboardView />;
}

