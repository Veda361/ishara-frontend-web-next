import type { Metadata } from 'next';
import { AccountSelection } from '@/components/auth/AccountSelection';
import { MOCK_LINKED_ACCOUNTS } from '@/features/authentication/data/mockAccounts';

export const metadata: Metadata = {
  title: 'Select Your Account',
  description:
    'Choose a Google-linked Passenger or Driver/Conductor account to continue in ISHAARA.',
};

export default function SelectAccountPage() {
  return <AccountSelection initialAccounts={MOCK_LINKED_ACCOUNTS} />;
}

