import Image from 'next/image';
import Link from 'next/link';
import { APP_CONFIG } from '@/config/app';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import styles from './BrandLogo.module.css';

export interface BrandLogoProps {
  variant?: 'ribbon' | 'pin';
  size?: 'sm' | 'md' | 'lg';
  orientation?: 'horizontal' | 'vertical';
  showTagline?: boolean;
  taglineText?: string;
  href?: string | null;
  className?: string;
}

export function BrandLogo({
  variant = 'ribbon',
  size = 'md',
  orientation = 'horizontal',
  showTagline = false,
  taglineText,
  href = APP_ROUTES.home,
  className,
}: BrandLogoProps) {
  const resolvedTagline =
    taglineText ??
    (variant === 'pin' ? APP_CONFIG.secondaryTagline : APP_CONFIG.tagline);

  const iconSrc =
    variant === 'pin'
      ? '/images/ishaara-pin-mark.png'
      : '/images/ishaara-ribbon-mark.png';

  const iconDimensions =
    variant === 'pin'
      ? { sm: { w: 32, h: 38 }, md: { w: 42, h: 50 }, lg: { w: 52, h: 62 } }[size]
      : { sm: { w: 36, h: 35 }, md: { w: 46, h: 44 }, lg: { w: 72, h: 69 } }[size];

  const content = (
    <span
      className={cn(
        styles.root,
        styles[size],
        styles[orientation],
        className,
      )}
    >
      <span className={styles.markWrap}>
        <Image
          src={iconSrc}
          alt={`${APP_CONFIG.brandName} emblem`}
          width={iconDimensions.w}
          height={iconDimensions.h}
          className={styles.markImage}
          priority
        />
      </span>
      <span className={styles.textGroup}>
        <span className={styles.wordmark}>
          ISH
          <span className={variant === 'pin' ? styles.accentLetters : undefined}>
            AA
          </span>
          RA
        </span>
        {showTagline ? (
          <span className={styles.tagline}>{resolvedTagline}</span>
        ) : null}
      </span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className={styles.link} aria-label={`${APP_CONFIG.brandName} home`}>
        {content}
      </Link>
    );
  }

  return content;
}

