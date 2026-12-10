import Image from 'next/image';
import { ArrowRight, Bus, MapPin, ShieldCheck, Users } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_CONFIG } from '@/config/app';
import { APP_ROUTES } from '@/config/routes';
import styles from './WelcomeHero.module.css';

const PLATFORM_HIGHLIGHTS = [
  {
    icon: MapPin,
    label: 'Route & stop visibility',
  },
  {
    icon: Users,
    label: 'Passenger & driver portals',
  },
  {
    icon: ShieldCheck,
    label: 'Verified campus transit',
  },
] as const;

export function WelcomeHero() {
  return (
    <section className={styles.section} aria-labelledby="welcome-heading">
      <div className={styles.campusBackdrop} aria-hidden="true" />

      <PageContainer className={styles.grid}>
        {/* Mobile-only centered brand lockup matching Figma 17:2 composition */}
        <div className={styles.mobileBrand}>
          <BrandLogo
            variant="ribbon"
            size="lg"
            orientation="vertical"
            href={null}
          />
        </div>

        <div className={styles.copyColumn}>
          <div className={styles.eyebrow}>
            <Bus size={15} aria-hidden="true" />
            <span>Campus Transit Operations</span>
          </div>

          <p className={styles.desktopWordmark} aria-hidden="true">
            {APP_CONFIG.brandName}
          </p>

          <h1 id="welcome-heading" className={styles.heading}>
            {APP_CONFIG.tagline}
          </h1>

          <p className={styles.description}>
            Coordinate daily campus shuttles from one unified workspace. Discover live
            routes and stops as a passenger, or manage verified trips and boarding
            requests as a driver or conductor.
          </p>

          <div className={styles.ctaRow}>
            <PrimaryButton
              href={APP_ROUTES.auth.selectAccount}
              variant="gradient"
              size="lg"
              className={styles.primaryCta}
            >
              <span>Get Started</span>
              <ArrowRight size={19} aria-hidden="true" />
            </PrimaryButton>

            <PrimaryButton
              href={APP_ROUTES.auth.selectAccount}
              variant="secondary"
              size="lg"
              className={styles.secondaryCta}
            >
              Select Role Account
            </PrimaryButton>
          </div>

          <ul className={styles.highlights} aria-label="Platform capabilities">
            {PLATFORM_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label} className={styles.highlightItem}>
                  <span className={styles.highlightIcon} aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.visualColumn}>
          <div className={styles.illustrationStage}>
            <div className={styles.illustrationFrame}>
              <Image
                src="/images/ishaara-campus-bus-scene.png"
                alt="ISHAARA campus shuttle bus driving along a tree-lined university campus road"
                width={1349}
                height={880}
                priority
                sizes="(max-width: 767px) 100vw, (max-width: 1200px) 52vw, 620px"
                className={styles.illustrationImage}
              />
            </div>

            <div className={styles.stageFooter}>
              <div className={styles.stageBadge}>
                <span className={styles.statusDot} aria-hidden="true" />
                <span>Unified Campus Shuttle Network</span>
              </div>
              <span className={styles.stageMeta}>Web Portal · Role-Based Access</span>
            </div>
          </div>
        </div>

        {/* Mobile CTA below the prominent bus illustration, matching Figma 17:2 */}
        <div className={styles.mobileCtaWrap}>
          <PrimaryButton
            href={APP_ROUTES.auth.selectAccount}
            variant="gradient"
            size="lg"
            fullWidth
          >
            <span>Get Started</span>
            <ArrowRight size={19} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </PageContainer>
    </section>
  );
}

