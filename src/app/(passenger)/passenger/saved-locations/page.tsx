import type { Metadata } from 'next';
import { SavedLocationsScreen } from '@/features/passenger/screens/PassengerProfileSubScreens';

export const metadata: Metadata = {
  title: 'Saved Locations | ISHAARA Student',
  description: 'Manage saved hostel, campus, and shuttle stops.',
};

export default function PassengerSavedLocationsPage() {
  return <SavedLocationsScreen />;
}

