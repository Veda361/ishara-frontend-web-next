import type { Metadata } from 'next';
import { AccountSelection } from '@/components/auth/AccountSelection';

export const metadata: Metadata = {
  title: 'Select Portal or Resume Session',
  description:
    'Resume your verified ISHAARA session or choose Passenger or Driver/Conductor sign-in.',
};

export default function SelectAccountPage() {
  return <AccountSelection />;
}
