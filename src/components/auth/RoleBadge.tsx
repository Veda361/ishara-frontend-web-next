import { Compass, User } from 'lucide-react';
import type { AccountRole } from '@/types/auth';
import { cn } from '@/lib/utils';
import styles from './RoleBadge.module.css';

export interface RoleBadgeProps {
  role: AccountRole;
  label?: string;
  className?: string;
}

export function RoleBadge({ role, label, className }: RoleBadgeProps) {
  const isDriver = role === 'DRIVER_CONDUCTOR';
  const resolvedLabel =
    label ?? (isDriver ? 'Driver / Conductor' : 'Passenger / User');

  return (
    <span
      className={cn(
        styles.badge,
        isDriver ? styles.driver : styles.passenger,
        className,
      )}
    >
      {isDriver ? (
        <Compass size={14} className={styles.icon} aria-hidden="true" />
      ) : (
        <User size={14} className={styles.icon} aria-hidden="true" />
      )}
      <span>{resolvedLabel}</span>
    </span>
  );
}

