import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { APP_ROUTES } from '@/config/routes';
import styles from './AuthHeader.module.css';

export interface AuthHeaderProps {
  backHref?: string;
  backLabel?: string;
  showBrand?: boolean;
  rightSlot?: React.ReactNode;
}

export function AuthHeader({
  backHref = APP_ROUTES.home,
  backLabel = 'Back',
  showBrand = true,
  rightSlot,
}: AuthHeaderProps) {
  return (
    <header className={styles.header}>
      <PageContainer className={styles.inner}>
        <div className={styles.leftGroup}>
          <Link href={backHref} className={styles.backLink} aria-label={backLabel}>
            <ChevronLeft size={20} aria-hidden="true" />
            <span className={styles.backText}>{backLabel}</span>
          </Link>
          {showBrand ? (
            <span className={styles.brandDesktop}>
              <BrandLogo variant="ribbon" size="sm" />
            </span>
          ) : null}
        </div>

        <div className={styles.rightGroup}>
          {rightSlot ?? (
            <span className={styles.secureBadge}>Campus Auth</span>
          )}
        </div>
      </PageContainer>
    </header>
  );
}

