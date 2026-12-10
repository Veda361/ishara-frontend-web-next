'use client';

import Link from 'next/link';
import { Compass, Home, Search, Ticket, User } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { usePassenger } from '../hooks/usePassenger';
import styles from './PassengerAppShell.module.css';

export type PassengerNavTab = 'home' | 'my-rides' | 'explore' | 'profile';

interface PassengerAppShellProps {
  activeTab: PassengerNavTab;
  children: React.ReactNode;
}

const STUDENT_NAV_ITEMS: readonly {
  id: PassengerNavTab;
  label: string;
  href: string;
  icon: typeof Home;
}[] = [
  {
    id: 'home',
    label: 'Home',
    href: APP_ROUTES.passenger.dashboard,
    icon: Home,
  },
  {
    id: 'my-rides',
    label: 'My Rides',
    href: APP_ROUTES.passenger.myRides,
    icon: Ticket,
  },
  {
    id: 'explore',
    label: 'Explore',
    href: APP_ROUTES.passenger.search,
    icon: Compass,
  },
  {
    id: 'profile',
    label: 'Profile',
    href: APP_ROUTES.passenger.profile,
    icon: User,
  },
];

export function PassengerAppShell({
  activeTab,
  children,
}: PassengerAppShellProps) {
  const { bookings } = usePassenger();
  const activeRidesCount = bookings.filter(
    (b) =>
      b.status === 'REQUEST_SENT' ||
      b.status === 'DRIVER_ACCEPTED' ||
      b.status === 'DRIVER_ARRIVING' ||
      b.status === 'IN_PROGRESS',
  ).length;

  return (
    <div className={styles.shell}>
      <header className={styles.topHeader}>
        <PageContainer className={styles.topInner}>
          <div className={styles.brandRow}>
            <BrandLogo
              variant="ribbon"
              size="sm"
              href={APP_ROUTES.passenger.dashboard}
            />
            <span className={styles.studentPill}>Student Commute</span>
          </div>

          <nav className={styles.desktopNav} aria-label="Student navigation">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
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
                  {item.id === 'my-rides' && activeRidesCount > 0 ? (
                    <span className={styles.navBadge}>{activeRidesCount}</span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <Link
            href={APP_ROUTES.passenger.search}
            className={styles.headerActionCta}
          >
            <Search size={14} aria-hidden="true" />
            <span>Find a Ride</span>
          </Link>
        </PageContainer>
      </header>

      <div className={styles.body}>{children}</div>

      <nav className={styles.bottomNav} aria-label="Student mobile navigation">
        {STUDENT_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                styles.bottomItem,
                isActive && styles.bottomItemActive,
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className={styles.bottomIconWrap}>
                <Icon size={20} aria-hidden="true" />
                {item.id === 'my-rides' && activeRidesCount > 0 ? (
                  <span className={styles.bottomBadge}>{activeRidesCount}</span>
                ) : null}
              </span>
              <span>{item.label}</span>
              {isActive ? (
                <span className={styles.activeBar} aria-hidden="true" />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

