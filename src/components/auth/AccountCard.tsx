'use client';

import Image from 'next/image';
import { Mail, Phone } from 'lucide-react';
import type { LinkedAccount } from '@/types/auth';
import { RoleBadge } from '@/components/auth/RoleBadge';
import { cn, getInitials } from '@/lib/utils';
import styles from './AccountCard.module.css';

export interface AccountCardProps {
  account: LinkedAccount;
  selected: boolean;
  onSelect: (accountId: string) => void;
}

export function AccountCard({ account, selected, onSelect }: AccountCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(account.id)}
      className={cn(styles.card, selected && styles.selected)}
    >
      <div className={styles.avatarWrap}>
        {account.avatarUrl ? (
          <Image
            src={account.avatarUrl}
            alt={`${account.fullName} profile photo`}
            width={72}
            height={72}
            className={styles.avatar}
          />
        ) : (
          <span className={styles.avatarFallback} aria-hidden="true">
            {getInitials(account.fullName)}
          </span>
        )}
      </div>

      <div className={styles.details}>
        <div className={styles.headerRow}>
          <span className={styles.name}>{account.fullName}</span>
        </div>

        <RoleBadge role={account.role} label={account.roleLabel} />

        <div className={styles.metaList}>
          <span className={styles.metaItem}>
            <Phone size={14} className={styles.metaIcon} aria-hidden="true" />
            <span>{account.phoneNumber}</span>
          </span>
          <span className={styles.metaItem}>
            <Mail size={14} className={styles.metaIcon} aria-hidden="true" />
            <span className={styles.emailText}>{account.email}</span>
          </span>
        </div>
      </div>

      <span
        className={cn(styles.radioOuter, selected && styles.radioOuterSelected)}
        aria-hidden="true"
      >
        {selected ? <span className={styles.radioInner} /> : null}
      </span>
    </button>
  );
}

