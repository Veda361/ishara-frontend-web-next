import Link from 'next/link';
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { RoleBadge } from '@/components/auth/RoleBadge';
import { APP_ROUTES } from '@/config/routes';
import type { AccountRole } from '@/types/auth';
import styles from './RolePortalPlaceholder.module.css';

export interface UpcomingModuleItem {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface RolePortalPlaceholderProps {
  role: AccountRole;
  brandVariant: 'ribbon' | 'pin';
  headingId: string;
  heading: string;
  description: string;
  modules: readonly UpcomingModuleItem[];
}

export function RolePortalPlaceholder({
  role,
  brandVariant,
  headingId,
  heading,
  description,
  modules,
}: RolePortalPlaceholderProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <PageContainer className={styles.headerInner}>
          <BrandLogo variant={brandVariant} size="sm" />
          <div className={styles.headerActions}>
            <Link href={APP_ROUTES.auth.selectAccount} className={styles.switchLink}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Switch Account</span>
            </Link>
          </div>
        </PageContainer>
      </header>

      <main className={styles.main}>
        <PageContainer size="narrow">
          <section className={styles.panel} aria-labelledby={headingId}>
            <div className={styles.panelHeader}>
              <RoleBadge role={role} />
              <span className={styles.phaseTag}>Phase 1 Route Placeholder</span>
            </div>

            <h1 id={headingId} className={styles.heading}>
              {heading}
            </h1>
            <p className={styles.subtitle}>{description}</p>

            <div className={styles.roadmapGrid}>
              {modules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <article key={mod.id} className={styles.moduleCard}>
                    <span className={styles.moduleIcon} aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <h2 className={styles.moduleTitle}>{mod.title}</h2>
                    <p className={styles.moduleDesc}>{mod.description}</p>
                  </article>
                );
              })}
            </div>

            <div className={styles.footerActions}>
              <PrimaryButton href={APP_ROUTES.auth.selectAccount} variant="primary" size="md">
                Choose Another Account
              </PrimaryButton>
              <PrimaryButton href={APP_ROUTES.home} variant="secondary" size="md">
                Return to Welcome
              </PrimaryButton>
            </div>
          </section>
        </PageContainer>
      </main>
    </div>
  );
}

