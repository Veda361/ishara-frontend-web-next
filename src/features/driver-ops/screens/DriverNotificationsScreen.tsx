'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BellOff,
  Building2,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  IndianRupee,
  Megaphone,
  Navigation,
  Star,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { useDriverOps } from '../hooks/useDriverOps';
import type {
  DriverNotification,
  NotificationFilterCategory,
  NotificationGroup,
} from '../types';
import styles from './DriverNotificationsScreen.module.css';

const FILTER_OPTIONS: readonly {
  id: NotificationFilterCategory;
  label: string;
}[] = [
  { id: 'ALL', label: 'All' },
  { id: 'RIDES', label: 'Rides' },
  { id: 'PASSENGERS', label: 'Passengers' },
  { id: 'EARNINGS', label: 'Earnings' },
  { id: 'ALERTS', label: 'Alerts' },
];

const GROUP_ORDER: readonly { key: NotificationGroup; label: string }[] = [
  { key: 'TODAY', label: 'Today' },
  { key: 'YESTERDAY', label: 'Yesterday' },
  { key: 'EARLIER', label: 'Earlier' },
];

const TONE_COLORS: Record<
  DriverNotification['iconTone'],
  { bg: string; fg: string }
> = {
  green: { bg: '#dcfce7', fg: '#15803d' },
  blue: { bg: '#dbeafe', fg: '#1d4ed8' },
  amber: { bg: '#fef3c7', fg: '#d97706' },
  purple: { bg: '#f3e8ff', fg: '#7e22ce' },
  pink: { bg: '#fce7f3', fg: '#be185d' },
  red: { bg: '#fee2e2', fg: '#dc2626' },
};

function renderNotificationIcon(iconKey: DriverNotification['iconKey']) {
  switch (iconKey) {
    case 'check':
      return <Check size={18} aria-hidden="true" />;
    case 'user_plus':
      return <UserPlus size={18} aria-hidden="true" />;
    case 'clock':
      return <Clock size={18} aria-hidden="true" />;
    case 'rupee':
      return <IndianRupee size={18} aria-hidden="true" />;
    case 'star':
      return <Star size={18} aria-hidden="true" />;
    case 'navigation':
      return <Navigation size={18} aria-hidden="true" />;
    case 'users':
      return <Users size={18} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle size={18} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone size={18} aria-hidden="true" />;
    case 'building':
      return <Building2 size={18} aria-hidden="true" />;
  }
}

export function DriverNotificationsScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDriverOps();

  const [category, setCategory] = useState<NotificationFilterCategory>('ALL');
  const [selectedNotification, setSelectedNotification] =
    useState<DriverNotification | null>(null);

  const filtered = useMemo(() => {
    if (category === 'ALL') return notifications;
    return notifications.filter((item) => item.category === category);
  }, [category, notifications]);

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((grp) => {
      const items = filtered.filter((n) => n.group === grp.key);
      return {
        ...grp,
        dateLabel: items[0]?.groupDateLabel ?? '',
        items,
      };
    }).filter((grp) => grp.items.length > 0);
  }, [filtered]);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Driver Notifications" />
    );
  }

  const handleSelectItem = (item: DriverNotification) => {
    if (!item.read) {
      markNotificationRead(item.id);
    }
    setSelectedNotification({ ...item, read: true });
  };

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header */}
          <div className={styles.headerBar}>
            <div className={styles.headerLeft}>
              <Link
                href={APP_ROUTES.driver.profile}
                className={commonStyles.backCircleBtn}
                aria-label="Back to Driver Profile"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              <div>
                <h1 className={styles.heading}>Notifications</h1>
                <p className={styles.subtitle}>
                  Stay updated with your rides and activity ({unreadNotificationsCount} unread).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={unreadNotificationsCount === 0}
              className={styles.markAllBtn}
            >
              <CheckCheck size={16} aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          </div>

          {/* Category Filters */}
          <div
            className={styles.filterRow}
            role="tablist"
            aria-label="Filter notifications by category"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(opt.id)}
                  className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Selected Notification Detail Preview */}
          {selectedNotification ? (
            <section
              className={styles.detailDrawer}
              aria-label="Notification details"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0b46f6' }}>
                    {selectedNotification.category} · {selectedNotification.timeLabel}
                  </span>
                  <h2 style={{ margin: '4px 0 0', fontSize: '1.05rem', fontWeight: 800 }}>
                    {selectedNotification.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotification(null)}
                  className={commonStyles.closeBtn}
                  aria-label="Close notification detail"
                >
                  <X size={16} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-secondary)' }}>
                {selectedNotification.description}
              </p>
              {selectedNotification.routeHint ? (
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                  Route: {selectedNotification.routeHint}
                </p>
              ) : null}
              {selectedNotification.actionHref ? (
                <div>
                  <PrimaryButton
                    href={selectedNotification.actionHref}
                    variant="driver"
                    size="md"
                  >
                    Open Related Screen
                  </PrimaryButton>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Notification Groups */}
          {grouped.length === 0 ? (
            <section
              style={{
                backgroundColor: '#ffffff',
                border: '1px dashed #c8d4eb',
                borderRadius: '20px',
                padding: '36px 20px',
                textAlign: 'center',
              }}
            >
              <BellOff size={28} color="#64748b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>
                No notifications in {category.toLowerCase()}
              </h2>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                Updates about accepted requests, earnings, and safety alerts will appear here.
              </p>
            </section>
          ) : (
            grouped.map((group) => (
              <section key={group.key} aria-label={group.label}>
                <div className={styles.groupHeader}>
                  <h2 className={styles.groupTitle}>{group.label}</h2>
                  <span className={styles.groupDate}>{group.dateLabel}</span>
                </div>

                <div className={styles.list}>
                  {group.items.map((item) => {
                    const tone = TONE_COLORS[item.iconTone];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectItem(item)}
                        className={`${styles.itemBtn} ${!item.read ? styles.itemUnreadSurface : ''}`}
                      >
                        <div className={styles.itemLeft}>
                          <span
                            className={styles.iconTile}
                            style={{ backgroundColor: tone.bg, color: tone.fg }}
                          >
                            {renderNotificationIcon(item.iconKey)}
                          </span>
                          <div>
                            <p className={styles.itemTitle}>{item.title}</p>
                            <p className={styles.itemDesc}>{item.description}</p>
                            {item.routeHint ? (
                              <p className={styles.itemHint}>{item.routeHint}</p>
                            ) : null}
                          </div>
                        </div>

                        <div className={styles.itemRight}>
                          <span className={styles.timeLabel}>
                            {item.timeLabel}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {!item.read ? (
                              <span
                                className={styles.unreadDot}
                                aria-label="Unread"
                              />
                            ) : null}
                            <ChevronRight
                              size={16}
                              color="#94a3b8"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

