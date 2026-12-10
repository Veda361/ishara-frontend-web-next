import type { Metadata } from 'next';
import { PassengerDashboardView } from '@/features/passenger/dashboard/PassengerDashboardView';

export const metadata: Metadata = {
  title: 'Passenger Commute Portal',
  description:
    'Role-guarded portal for the ISHAARA passenger dashboard and ride finder experience.',
};

export default function PassengerPortalPage() {
  return <PassengerDashboardView />;
}
