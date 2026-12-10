import { cn } from '@/lib/utils';
import styles from './OnboardingShell.module.css';

export interface OnboardingShellProps {
  header?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function OnboardingShell({
  header,
  children,
  maxWidth = 'md',
  className,
}: OnboardingShellProps) {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={cn(styles.frame, styles[maxWidth], className)}>
          {header}
          <div className={styles.body}>{children}</div>
        </div>
      </main>
    </div>
  );
}

