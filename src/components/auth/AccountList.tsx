'use client';

import type { LinkedAccount } from '@/types/auth';
import { AccountCard } from '@/components/auth/AccountCard';
import styles from './AccountList.module.css';

export interface AccountListProps {
  accounts: readonly LinkedAccount[];
  selectedAccountId: string | null;
  onSelectAccount: (accountId: string) => void;
}

export function AccountList({
  accounts,
  selectedAccountId,
  onSelectAccount,
}: AccountListProps) {
  return (
    <div
      className={styles.list}
      role="radiogroup"
      aria-label="Linked ISHAARA accounts"
    >
      {accounts.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          selected={account.id === selectedAccountId}
          onSelect={onSelectAccount}
        />
      ))}
    </div>
  );
}

