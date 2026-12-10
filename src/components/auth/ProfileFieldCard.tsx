import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './ProfileFieldCard.module.css';

export interface ProfileFieldCardProps {
  htmlFor?: string;
  label: string;
  icon: LucideIcon;
  trailing?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function ProfileFieldCard({
  htmlFor,
  label,
  icon: Icon,
  trailing,
  error,
  children,
  className,
}: ProfileFieldCardProps) {
  return (
    <div className={styles.wrapper}>
      <div className={cn(styles.card, error && styles.cardError, className)}>
        <span className={styles.iconCircle} aria-hidden="true">
          <Icon size={18} />
        </span>

        <div className={styles.body}>
          {htmlFor ? (
            <label htmlFor={htmlFor} className={styles.label}>
              {label}
            </label>
          ) : (
            <span className={styles.label}>{label}</span>
          )}
          <div className={styles.control}>{children}</div>
        </div>

        {trailing ? <div className={styles.trailing}>{trailing}</div> : null}
      </div>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

