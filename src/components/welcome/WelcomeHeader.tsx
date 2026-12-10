import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import styles from './WelcomeHeader.module.css';

export function WelcomeHeader() {
  return (
    <header className={styles.header}>
      <PageContainer className={styles.inner}>
        <BrandLogo variant="ribbon" size="sm" />

        <nav className={styles.nav} aria-label="Primary navigation">
          <Link href={APP_ROUTES.driver.login} className={styles.navLink}>
            Driver Login
          </Link>
          <Link href={APP_ROUTES.auth.login} className={styles.navLink}>
            Sign In
          </Link>
          <Link href={APP_ROUTES.auth.selectAccount} className={styles.navLink}>
            Account Selection
          </Link>
          <Link href={APP_ROUTES.passenger.dashboard} className={styles.navLink}>
            Passenger
          </Link>
        </nav>

        <div className={styles.actions}>
          <PrimaryButton
            href={APP_ROUTES.auth.selectAccount}
            variant="primary"
            size="md"
            className={styles.desktopCta}
          >
            <span>Get Started</span>
            <ArrowRight size={16} aria-hidden="true" />
          </PrimaryButton>
          <Link href={APP_ROUTES.auth.selectAccount} className={styles.mobileLink}>
            Sign in
          </Link>
        </div>
      </PageContainer>
    </header>
  );
}

