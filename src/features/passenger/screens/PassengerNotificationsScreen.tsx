'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BellOff,
  CheckCheck,
  MoreVertical,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import {
  NotificationCard,
  NotificationTabs,
} from '../components/NotificationComponents';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { passengerService } from '../services/passengerService';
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
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
  } = usePassenger();

  const [activeTab, setActiveTab] =
    useState<PassengerNotificationCategory>('ALL');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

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
      markNotificationRead(item.id);
    }
    router.push(item.destinationHref);
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header with Overflow Menu */}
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

            <div style={{ position: 'relative' }}>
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
                      markAllNotificationsRead();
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

                  <button
                    type="button"
                    role="menuitem"
                    disabled={notifications.length === 0}
                    onClick={() => {
                      setMenuOpen(false);
                      setShowClearConfirm(true);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 12px',
                      border: 0,
                      borderRadius: '10px',
                      backgroundColor: 'transparent',
                      color: '#ef3548',
                      fontWeight: 700,
                      fontSize: '0.84375rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>Clear notifications</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <NotificationTabs
            activeTab={activeTab}
            onSelectTab={setActiveTab}
          />

          {grouped.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '36px 20px' }}
            >
              <BellOff size={30} color="#777b9b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.1rem', fontWeight: 800 }}>
                No notifications
              </h2>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#777b9b' }}>
                Ride confirmations, bus arrivals, and payment updates will appear
                here.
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

      <ConfirmationDialog
        open={showClearConfirm}
        title="Clear all notifications?"
        description="This removes all passenger notification cards from the current session list."
        confirmLabel="Clear All"
        cancelLabel="Keep"
        tone="danger"
        onCancel={() => setShowClearConfirm(false)}
        onConfirm={() => {
          clearAllNotifications();
          setShowClearConfirm(false);
        }}
      />
    </PassengerAppShell>
  );
}

