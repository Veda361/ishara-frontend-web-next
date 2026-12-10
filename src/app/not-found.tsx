import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import styles from './not-found.module.css';

export default function NotFoundPage() {
  return (
    <main className={styles.page}>
      <PageContainer size="narrow" className={styles.inner}>
        <BrandLogo variant="pin" size="md" showTagline />
        <h1 className={styles.heading}>Page not found</h1>
        <p className={styles.description}>
          The ISHAARA route you requested does not exist in this frontend
          foundation milestone.
        </p>
        <div className={styles.actions}>
          <PrimaryButton href={APP_ROUTES.home} variant="primary" size="md">
            Go to Welcome
          </PrimaryButton>
          <PrimaryButton
            href={APP_ROUTES.auth.selectAccount}
            variant="secondary"
            size="md"
          >
            Select Account
          </PrimaryButton>
        </div>
      </PageContainer>
    </main>
  );
}

