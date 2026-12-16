'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCheck,
  MoreVertical,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import {
  NotificationCard,
  NotificationTabs,
} from '../components/NotificationComponents';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { passengerService } from '../services/passengerService';
import {
  attachForegroundPushListener,
  enableAndRegisterWebPush,
  getBrowserNotificationPermission,
  isWebPushBrowserSupported,
} from '../services/pushNotifications';
import type {
  PassengerNotification,
  PassengerNotificationCategory,
  PassengerNotificationGroup,
} from '../types';

const GROUPS: readonly { key: PassengerNotificationGroup; title: string }[] = [
  { key: 'TODAY', title: 'Today' },
  { key: 'EARLIER', title: 'Earlier' },
  { key: 'THIS_MONTH', title: 'This Month' },
];

export function PassengerNotificationsScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    notifications,
    notificationsLoading,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    refreshNotifications,
  } = usePassenger();

  const [activeTab, setActiveTab] =
    useState<PassengerNotificationCategory>('ALL');
  const [menuOpen, setMenuOpen] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | 'unsupported'
  >('unsupported');

  useEffect(() => {
    setBrowserPermission(getBrowserNotificationPermission());
    if (!guard.authorized) return;

    const controller = new AbortController();
    void refreshNotifications(controller.signal);

    let cleanupPush: (() => void) | undefined;
    void attachForegroundPushListener((msg) => {
      setPushStatusMsg(`${msg.title}${msg.body ? `: ${msg.body}` : ''}`);
      void refreshNotifications();
    }).then((unsub) => {
      cleanupPush = unsub;
    });

    return () => {
      controller.abort();
      cleanupPush?.();
    };
  }, [guard.authorized, refreshNotifications]);

  const filtered = useMemo(
    () => passengerService.filterNotifications(notifications, activeTab),
    [notifications, activeTab],
  );

  const grouped = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        items: filtered.filter((n) => n.group === g.key),
      })).filter((g) => g.items.length > 0),
    [filtered],
  );

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Passenger Notifications" />
    );
  }

  const handleOpenNotification = (item: PassengerNotification) => {
    if (!item.read) {
      void markNotificationRead(item.id);
    }
    router.push(item.destinationHref);
  };

  const handleEnableWebPush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    const res = await enableAndRegisterWebPush('ISHAARA Passenger Web');
    setPushBusy(false);
    setBrowserPermission(getBrowserNotificationPermission());
    setPushStatusMsg(res.message);
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow} style={{ position: 'relative' }}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.profile)}
                className={commonStyles.backBtn}
                aria-label="Back to Profile"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <h1 className={commonStyles.pageTitle}>Notifications</h1>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
              <button
                type="button"
                onClick={() => void refreshNotifications()}
                className={commonStyles.backBtn}
                aria-label="Refresh notifications"
              >
                <RefreshCw size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((p) => !p)}
                className={commonStyles.backBtn}
                aria-label="Notification actions menu"
                aria-expanded={menuOpen}
              >
                <MoreVertical size={18} aria-hidden="true" />
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '46px',
                    zIndex: 20,
                    minWidth: '210px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e5f3',
                    borderRadius: '14px',
                    boxShadow: '0 12px 28px rgba(17, 21, 47, 0.14)',
                    padding: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={unreadNotificationsCount === 0}
                    onClick={() => {
                      void markAllNotificationsRead();
                      setMenuOpen(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 12px',
                      border: 0,
                      borderRadius: '10px',
                      backgroundColor: 'transparent',
                      color: '#11152f',
                      fontWeight: 700,
                      fontSize: '0.84375rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <CheckCheck size={16} color="#4035f5" aria-hidden="true" />
                    <span>Mark all as read</span>
                  </button>

                  <Link
                    href={APP_ROUTES.passenger.settings}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      color: '#11152f',
                      fontWeight: 700,
                      fontSize: '0.84375rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Settings size={16} color="#4035f5" aria-hidden="true" />
                    <span>Notification Preferences</span>
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          {isWebPushBrowserSupported() && browserPermission !== 'granted' ? (
            <section
              className={commonStyles.softLavenderCard}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Bell size={18} color="#4035f5" aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem', color: '#11152f' }}>
                    Enable Live Ride Push Alerts
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: '#5d6480' }}>
                    {browserPermission === 'denied'
                      ? 'Browser notification permission is blocked in site settings.'
                      : 'Receive booking acceptance, arrival, and safety updates via Firebase Web Push.'}
                  </span>
                </div>
              </div>
              {browserPermission !== 'denied' ? (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => void handleEnableWebPush()}
                  className={commonStyles.primaryCta}
                  style={{ width: 'auto', padding: '0 16px', minHeight: '38px' }}
                >
                  {pushBusy ? 'Enabling...' : 'Enable Push'}
                </button>
              ) : null}
            </section>
          ) : null}

          {pushStatusMsg ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {pushStatusMsg}
            </div>
          ) : null}

          <NotificationTabs
            activeTab={activeTab}
            onSelectTab={setActiveTab}
          />

          {notificationsLoading && notifications.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '32px 20px' }}
              aria-busy="true"
            >
              <p style={{ margin: 0, color: '#777b9b' }}>Loading notifications...</p>
            </section>
          ) : grouped.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '36px 20px' }}
            >
              <BellOff size={30} color="#777b9b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.1rem', fontWeight: 800 }}>
                No notifications
              </h2>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#777b9b' }}>
                Ride confirmations, arrival alerts, and payment updates will appear here.
              </p>
            </section>
          ) : (
            grouped.map((group) => (
              <section key={group.key} aria-label={group.title}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#11152f' }}>
                    {group.title}
                  </h2>
                  {group.key === 'TODAY' && unreadNotificationsCount > 0 ? (
                    <span style={{ fontSize: '0.84375rem', fontWeight: 700, color: '#4035f5' }}>
                      {unreadNotificationsCount} new
                    </span>
                  ) : null}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {group.items.map((item) => (
                    <NotificationCard
                      key={item.id}
                      item={item}
                      onOpen={handleOpenNotification}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}
