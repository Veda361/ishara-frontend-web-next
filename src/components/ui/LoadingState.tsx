import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './LoadingState.module.css';

export interface LoadingStateProps {
  label?: string;
  description?: string;
  compact?: boolean;
  className?: string;
}

export function LoadingState({
  label = 'Loading...',
  description,
  compact = false,
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(styles.root, compact && styles.compact, className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Loader2 size={compact ? 18 : 24} className={styles.spinner} aria-hidden="true" />
      <div className={styles.textGroup}>
        <p className={styles.label}>{label}</p>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
    </div>
  );
}

