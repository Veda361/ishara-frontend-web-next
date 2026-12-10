'use client';

import Link from 'next/link';
import {
  Bell,
  Bus,
  FileText,
  Home,
  IndianRupee,
  ShieldAlert,
  User,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { APP_ROUTES } from '@/config/routes';
import { useDriverOps } from '@/features/driver-ops/hooks/useDriverOps';
import { cn } from '@/lib/utils';
import styles from './DriverAppShell.module.css';

export type DriverNavTab =
  | 'home'
  | 'requests'
  | 'trips'
  | 'earnings'
  | 'profile'
  | 'sos';

export interface DriverAppShellProps {
  activeTab: DriverNavTab;
  onTabChange?: (tab: DriverNavTab) => void;
  driverTypeBadge?: string;
  children: React.ReactNode;
}

const DESKTOP_NAV_ITEMS: readonly {
  id: Exclude<DriverNavTab, 'sos'>;
  label: string;
  icon: typeof Home;
  href: string;
}[] = [
  {
    id: 'home',
    label: 'Home',
    icon: Home,
    href: `${APP_ROUTES.driver.dashboard}?tab=home`,
  },
  {
    id: 'requests',
    label: 'Requests',
    icon: FileText,
    href: APP_ROUTES.driver.requests,
  },
  {
    id: 'trips',
    label: 'Trips',
    icon: Bus,
    href: `${APP_ROUTES.driver.dashboard}?tab=trips`,
  },
  {
    id: 'earnings',
    label: 'Earnings',
    icon: IndianRupee,
    href: APP_ROUTES.driver.earnings,
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: User,
    href: APP_ROUTES.driver.profile,
  },
];

export function DriverAppShell({
  activeTab,
  onTabChange,
  driverTypeBadge,
  children,
}: DriverAppShellProps) {
  const { pendingRequestsCount, unreadNotificationsCount, capabilities } =
    useDriverOps();

  const resolvedBadge =
    driverTypeBadge ??
    (capabilities.driverType === 'AGENCY' ? 'Agency Driver' : 'Individual Driver');

  const canHandleDashboardTab = (id: DriverNavTab) =>
    Boolean(onTabChange && (id === 'home' || id === 'trips'));

  return (
    <div className={styles.shell}>
      <header className={styles.topHeader}>
        <PageContainer className={styles.topInner}>
          <div className={styles.brandCluster}>
            <BrandLogo variant="pin" size="sm" href={APP_ROUTES.driver.dashboard} />
            <span className={styles.modeSubtitle}>Driver Mode</span>
          </div>

          <nav className={styles.desktopNav} aria-label="Driver sections">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount =
                item.id === 'requests' ? pendingRequestsCount : 0;

              if (canHandleDashboardTab(item.id) && onTabChange) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={cn(
                      styles.desktopLink,
                      isActive && styles.desktopLinkActive,
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                    {badgeCount > 0 ? (
                      <span className={styles.navBadge}>{badgeCount}</span>
                    ) : null}
                  </button>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    styles.desktopLink,
                    isActive && styles.desktopLinkActive,
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                  {badgeCount > 0 ? (
                    <span className={styles.navBadge}>{badgeCount}</span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className={styles.headerActions}>
            <span className={styles.rolePill}>{resolvedBadge}</span>

            <Link
              href={APP_ROUTES.driver.notifications}
              className={styles.iconActionBtn}
              aria-label={`Driver notifications${unreadNotificationsCount > 0 ? `, ${unreadNotificationsCount} unread` : ''}`}
            >
              <Bell size={18} aria-hidden="true" />
              {unreadNotificationsCount > 0 ? (
                <span className={styles.iconBadge}>
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              ) : null}
            </Link>

            <Link
              href={APP_ROUTES.driver.sos}
              className={cn(
                styles.sosHeaderBtn,
                activeTab === 'sos' && styles.sosHeaderBtnActive,
              )}
            >
              <ShieldAlert size={15} aria-hidden="true" />
              <span>SOS</span>
            </Link>
          </div>
        </PageContainer>
      </header>

      <div className={styles.body}>{children}</div>

      <nav className={styles.bottomNav} aria-label="Driver mobile navigation">
        {canHandleDashboardTab('home') && onTabChange ? (
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className={cn(
              styles.bottomItem,
              activeTab === 'home' && styles.bottomItemActive,
            )}
            aria-current={activeTab === 'home' ? 'page' : undefined}
          >
            <Home size={20} aria-hidden="true" />
            <span>Home</span>
            {activeTab === 'home' ? (
              <span className={styles.activeBar} aria-hidden="true" />
            ) : null}
          </button>
        ) : (
          <Link
            href={`${APP_ROUTES.driver.dashboard}?tab=home`}
            className={cn(
              styles.bottomItem,
              activeTab === 'home' && styles.bottomItemActive,
            )}
            aria-current={activeTab === 'home' ? 'page' : undefined}
          >
            <Home size={20} aria-hidden="true" />
            <span>Home</span>
            {activeTab === 'home' ? (
              <span className={styles.activeBar} aria-hidden="true" />
            ) : null}
          </Link>
        )}

        <Link
          href={APP_ROUTES.driver.requests}
          className={cn(
            styles.bottomItem,
            activeTab === 'requests' && styles.bottomItemActive,
          )}
          aria-current={activeTab === 'requests' ? 'page' : undefined}
        >
          <span className={styles.bottomIconWrap}>
            <FileText size={20} aria-hidden="true" />
            {pendingRequestsCount > 0 ? (
              <span className={styles.bottomBadge}>{pendingRequestsCount}</span>
            ) : null}
          </span>
          <span>Requests</span>
          {activeTab === 'requests' ? (
            <span className={styles.activeBar} aria-hidden="true" />
          ) : null}
        </Link>

        <Link
          href={APP_ROUTES.driver.sos}
          className={styles.bottomSosWrap}
          aria-label="Open Driver SOS Emergency Screen"
          aria-current={activeTab === 'sos' ? 'page' : undefined}
        >
          <span
            className={cn(
              styles.bottomSosBtn,
              activeTab === 'sos' && styles.bottomSosBtnActive,
            )}
          >
            <ShieldAlert size={20} aria-hidden="true" />
            <span className={styles.bottomSosText}>SOS</span>
          </span>
        </Link>

        {canHandleDashboardTab('trips') && onTabChange ? (
          <button
            type="button"
            onClick={() => onTabChange('trips')}
            className={cn(
              styles.bottomItem,
              activeTab === 'trips' && styles.bottomItemActive,
            )}
            aria-current={activeTab === 'trips' ? 'page' : undefined}
          >
            <Bus size={20} aria-hidden="true" />
            <span>Trips</span>
            {activeTab === 'trips' ? (
              <span className={styles.activeBar} aria-hidden="true" />
            ) : null}
          </button>
        ) : (
          <Link
            href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
            className={cn(
              styles.bottomItem,
              activeTab === 'trips' && styles.bottomItemActive,
            )}
            aria-current={activeTab === 'trips' ? 'page' : undefined}
          >
            <Bus size={20} aria-hidden="true" />
            <span>Trips</span>
            {activeTab === 'trips' ? (
              <span className={styles.activeBar} aria-hidden="true" />
            ) : null}
          </Link>
        )}

        <Link
          href={APP_ROUTES.driver.profile}
          className={cn(
            styles.bottomItem,
            (activeTab === 'profile' || activeTab === 'earnings') &&
              styles.bottomItemActive,
          )}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
        >
          <User size={20} aria-hidden="true" />
          <span>Profile</span>
          {activeTab === 'profile' ? (
            <span className={styles.activeBar} aria-hidden="true" />
          ) : null}
        </Link>
      </nav>
    </div>
  );
}
