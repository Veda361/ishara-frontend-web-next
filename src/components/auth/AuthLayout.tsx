import { AuthHeader, type AuthHeaderProps } from '@/components/auth/AuthHeader';
import { PageContainer } from '@/components/common/PageContainer';
import { cn } from '@/lib/utils';
import styles from './AuthLayout.module.css';

export interface AuthLayoutProps {
  header?: AuthHeaderProps;
  aside?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'compact' | 'wide';
  className?: string;
}

export function AuthLayout({
  header,
  aside,
  children,
  maxWidth = 'wide',
  className,
}: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <AuthHeader {...header} />

      <main className={styles.main}>
        <PageContainer
          className={cn(
            styles.container,
            maxWidth === 'compact' ? styles.compact : styles.wide,
            className,
          )}
        >
          {aside ? (
            <div className={styles.splitGrid}>
              <aside className={styles.asidePanel}>{aside}</aside>
              <div className={styles.cardPanel}>{children}</div>
            </div>
          ) : (
            <div className={styles.centeredCard}>{children}</div>
          )}
        </PageContainer>
      </main>
    </div>
  );
}

