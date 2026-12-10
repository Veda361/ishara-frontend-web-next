'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bus, ShieldAlert } from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { MyRideCard } from '../components/MyRideComponents';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { TravelSafetyBottomSheet } from '../components/SafetyComponents';
import { usePassenger } from '../hooks/usePassenger';
import type { PassengerBooking } from '../types';

type MyRidesTab = 'UPCOMING' | 'ONGOING' | 'PAST';

export function MyRidesScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { state } = useAuthSession();
  const {
    bookings,
    liveLocationSharingActive,
    cancelBooking,
    advanceBookingStatus,
    toggleLiveLocationSharing,
    submitSafetyReport,
    triggerSos,
  } = usePassenger();

  const [tab, setTab] = useState<MyRidesTab>('UPCOMING');
  const [cancelTarget, setCancelTarget] = useState<PassengerBooking | null>(null);
  const [contactTarget, setContactTarget] = useState<PassengerBooking | null>(
    null,
  );
  const [safetySheetOpen, setSafetySheetOpen] = useState(false);
  const [safetyBooking, setSafetyBooking] = useState<PassengerBooking | null>(
    null,
  );

  const grouped = useMemo(() => {
    const upcoming = bookings.filter(
      (b) =>
        b.status === 'REQUEST_SENT' ||
        b.status === 'DRIVER_ACCEPTED' ||
        b.status === 'DRIVER_ARRIVING',
    );
    const ongoing = bookings.filter((b) => b.status === 'IN_PROGRESS');
    const past = bookings.filter(
      (b) => b.status === 'COMPLETED' || b.status === 'CANCELLED',
    );
    return { upcoming, ongoing, past };
  }, [bookings]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="My Rides" />;
  }

  const activeList =
    tab === 'UPCOMING'
      ? grouped.upcoming
      : tab === 'ONGOING'
        ? grouped.ongoing
        : grouped.past;

  const handleOpenSafety = (booking?: PassengerBooking | null) => {
    setSafetyBooking(
      booking ??
        grouped.ongoing[0] ??
        grouped.upcoming[0] ??
        null,
    );
    setSafetySheetOpen(true);
  };

  const handleTriggerSos = async (
    locationLabel: string,
    locationSource: 'BROWSER_GPS' | 'UNAVAILABLE_DEMO',
  ) => {
    const emergencyContactsCount = state.profile?.emergencyContact ? 1 : 3;
    await triggerSos({
      emergencyContactsCount,
      locationLabel,
      locationSource,
    });
    setSafetySheetOpen(false);
    router.push(APP_ROUTES.passenger.sos);
  };

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.dashboard)}
                className={commonStyles.backBtn}
                aria-label="Back to Student Home"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>My Rides</h1>
                <p className={commonStyles.pageSubtitle}>
                  Track requests, active trips, payments, and ride safety
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenSafety(null)}
              style={{
                padding: '9px 14px',
                borderRadius: '999px',
                border: '1px solid #fecdd3',
                backgroundColor: '#fff3f4',
                color: '#ef3548',
                fontSize: '0.8125rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <ShieldAlert size={15} aria-hidden="true" />
              <span>Travel Safety</span>
            </button>
          </div>

          {contactTarget ? (
            <div
              className={commonStyles.feedbackBannerInfo}
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                Driver Contact ({contactTarget.driverName} ·{' '}
                {contactTarget.serviceName}): Mock safety helpline proxy ready.
              </span>
              <div style={{ display: 'flex', gap: '10px' }}>
                <a
                  href="tel:+919876543210"
                  style={{ fontWeight: 800, color: '#3025d9' }}
                >
                  Open Dialer
                </a>
                <button
                  type="button"
                  onClick={() => setContactTarget(null)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    fontWeight: 700,
                    color: '#5d6480',
                    cursor: 'pointer',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : null}

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Ride categories"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '8px',
              backgroundColor: '#ffffff',
              padding: '6px',
              borderRadius: '14px',
              border: '1px solid #e6e8f6',
            }}
          >
            {(
              [
                ['UPCOMING', `Upcoming (${grouped.upcoming.length})`],
                ['ONGOING', `Ongoing (${grouped.ongoing.length})`],
                ['PAST', `Past (${grouped.past.length})`],
              ] as const
            ).map(([key, label]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: 0,
                    backgroundColor: active ? '#4035f5' : 'transparent',
                    color: active ? '#ffffff' : '#5d6480',
                    fontSize: '0.84375rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {activeList.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '32px 20px' }}
            >
              <Bus size={30} color="#777b9b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.125rem', fontWeight: 800 }}>
                No {tab.toLowerCase()} rides
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.875rem', color: '#777b9b' }}>
                Search nearby shuttles to book your next campus ride.
              </p>
              <Link
                href={APP_ROUTES.passenger.search}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Find a Ride
              </Link>
            </section>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {activeList.map((booking) => (
                <MyRideCard
                  key={booking.id}
                  booking={booking}
                  tab={tab}
                  onRequestCancel={setCancelTarget}
                  onContactDriver={setContactTarget}
                  onOpenSafety={handleOpenSafety}
                  onAdvanceDemoStatus={(id, nextStatus) => {
                    advanceBookingStatus(id, nextStatus);
                    if (nextStatus === 'IN_PROGRESS') setTab('ONGOING');
                    if (nextStatus === 'COMPLETED') setTab('PAST');
                  }}
                />
              ))}
            </div>
          )}
        </PageContainer>
      </main>

      {/* Cancel Request Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        title="Cancel ride request?"
        description={
          cancelTarget
            ? `Are you sure you want to cancel your request on ${cancelTarget.serviceName} (${cancelTarget.pickupName} → ${cancelTarget.destinationName})?`
            : ''
        }
        confirmLabel="Yes, Cancel Request"
        cancelLabel="Keep Request"
        tone="danger"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            cancelBooking(cancelTarget.id);
            setCancelTarget(null);
            setTab('PAST');
          }
        }}
      />

      {/* Travel Safety Bottom Sheet (Screen 7) */}
      <TravelSafetyBottomSheet
        open={safetySheetOpen}
        booking={safetyBooking}
        liveLocationSharingActive={liveLocationSharingActive}
        onClose={() => setSafetySheetOpen(false)}
        onConfirmTriggerSos={handleTriggerSos}
        onShareLocation={toggleLiveLocationSharing}
        onSubmitReport={submitSafetyReport}
      />
    </PassengerAppShell>
  );
}
