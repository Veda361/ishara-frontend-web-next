import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './OnboardingInput.module.css';

export interface OnboardingInputProps {
  id: string;
  label?: string;
  icon?: LucideIcon;
  trailing?: React.ReactNode;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export function OnboardingInput({
  id,
  label,
  icon: Icon,
  trailing,
  error,
  hint,
  children,
  className,
}: OnboardingInputProps) {
  return (
    <div className={cn(styles.group, className)}>
      {label ? (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      ) : null}

      <div className={cn(styles.box, error && styles.boxError)}>
        {Icon ? (
          <span className={styles.leadingIcon} aria-hidden="true">
            <Icon size={18} />
          </span>
        ) : null}

        <div className={styles.control}>{children}</div>

        {trailing ? <div className={styles.trailing}>{trailing}</div> : null}
      </div>

      {hint && !error ? <p className={styles.hint}>{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

