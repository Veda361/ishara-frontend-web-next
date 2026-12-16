'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bus, RefreshCw, ShieldAlert, Wifi } from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { BookingChatPanel } from '../components/BookingChatPanel';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { MyRideCard } from '../components/MyRideComponents';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { TravelSafetyBottomSheet } from '../components/SafetyComponents';
import { usePassenger } from '../hooks/usePassenger';
import { passengerService } from '../services/passengerService';
import type { LiveJourneyLocation } from '../hooks/usePassengerRealtime';
import type { PassengerBooking } from '../types';

type MyRidesTab = 'UPCOMING' | 'ONGOING' | 'PAST';

export function MyRidesScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { user } = useAuthSession();
  const {
    bookings,
    bookingsLoading,
    bookingsError,
    liveLocationSharingActive,
    realtimeStatus,
    liveLocationsByJourneyId,
    refreshBookings,
    cancelBooking,
    toggleLiveLocationSharing,
    createSupportTicket,
    triggerSos,
  } = usePassenger();

  const [tab, setTab] = useState<MyRidesTab>('UPCOMING');
  const [cancelTarget, setCancelTarget] = useState<PassengerBooking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [chatTarget, setChatTarget] = useState<PassengerBooking | null>(null);
  const [safetySheetOpen, setSafetySheetOpen] = useState(false);
  const [safetyBooking, setSafetyBooking] = useState<PassengerBooking | null>(null);
  const [fetchedTracking, setFetchedTracking] = useState<
    Record<string, LiveJourneyLocation | null>
  >({});

  const grouped = useMemo(() => {
    const upcoming = bookings.filter(
      (b) => b.backendStatus === 'PENDING' || b.backendStatus === 'ACCEPTED',
    );
    const ongoing = bookings.filter((b) => b.backendStatus === 'CONFIRMED');
    const past = bookings.filter(
      (b) =>
        b.backendStatus === 'COMPLETED' ||
        b.backendStatus === 'CANCELLED' ||
        b.backendStatus === 'REJECTED' ||
        b.backendStatus === 'EXPIRED',
    );
    return { upcoming, ongoing, past };
  }, [bookings]);

  // Initial REST snapshot for active confirmed rides so tracking displays before next GPS tick
  useEffect(() => {
    if (!guard.authorized || grouped.ongoing.length === 0) return;
    const controller = new AbortController();
    const journeyIds = Array.from(new Set(grouped.ongoing.map((b) => b.journeyId)));

    void Promise.all(
      journeyIds.map(async (journeyId) => {
        const state = await passengerService.getJourneyTracking(
          journeyId,
          controller.signal,
        );
        if (!controller.signal.aborted && state?.latestLocation) {
          const loc = state.latestLocation;
          setFetchedTracking((prev) => ({
            ...prev,
            [journeyId]: {
              journeyId: loc.journeyId,
              driverId: loc.driverProfileId,
              latitude: loc.latitude,
              longitude: loc.longitude,
              accuracyMeters: loc.accuracyMeters ?? undefined,
              speedKmh: loc.speedKmh ?? undefined,
              heading: loc.heading ?? undefined,
              recordedAt: loc.recordedAt,
              approximateEta: loc.approximateEta ?? undefined,
            },
          }));
        }
      }),
    );

    return () => controller.abort();
  }, [guard.authorized, grouped.ongoing]);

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
      booking ?? grouped.ongoing[0] ?? grouped.upcoming[0] ?? null,
    );
    setSafetySheetOpen(true);
  };

  const handleTriggerSos = async (payload: {
    coordinates?: { latitude: number; longitude: number; accuracyMeters?: number };
    locationLabel: string;
    description?: string;
  }) => {
    const targetBooking =
      safetyBooking ?? grouped.ongoing[0] ?? grouped.upcoming[0] ?? null;

    const res = await triggerSos({
      bookingId: targetBooking?.id,
      journeyId: targetBooking?.journeyId,
      incidentType: 'SECURITY_THREAT',
      coordinates: payload.coordinates,
      locationLabel: payload.locationLabel,
      description: payload.description,
    });

    if (res.ok) {
      setSafetySheetOpen(false);
      router.push(APP_ROUTES.passenger.sos);
    }
    return res;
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
                  Authoritative bookings, live tracking, chat, and safety
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                className={
                  realtimeStatus === 'CONNECTED'
                    ? commonStyles.pillGreen
                    : commonStyles.pillAmber
                }
                style={{ fontSize: '0.75rem' }}
              >
                <Wifi size={12} aria-hidden="true" />
                <span>
                  {realtimeStatus === 'CONNECTED'
                    ? 'Live'
                    : realtimeStatus === 'RECONNECTING'
                      ? 'Reconnecting'
                      : 'Sync'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => void refreshBookings()}
                className={commonStyles.backBtn}
                aria-label="Refresh bookings"
              >
                <RefreshCw size={15} aria-hidden="true" />
              </button>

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
          </div>

          {bookingsError ? (
            <div className={commonStyles.feedbackBannerError} role="alert">
              {bookingsError}
            </div>
          ) : null}

          {chatTarget && user?.id ? (
            <BookingChatPanel
              bookingId={chatTarget.id}
              currentUserId={user.id}
              driverName={chatTarget.driverName}
            />
          ) : null}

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
                ['ONGOING', `Active (${grouped.ongoing.length})`],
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

          {bookingsLoading && bookings.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '28px 20px' }}
              aria-busy="true"
            >
              <p style={{ margin: 0, color: '#777b9b' }}>Loading your bookings...</p>
            </section>
          ) : activeList.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '32px 20px' }}
            >
              <Bus size={30} color="#777b9b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.125rem', fontWeight: 800 }}>
                No {tab.toLowerCase()} rides
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.875rem', color: '#777b9b' }}>
                Search nearby individual or agency journeys to book your ride.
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
                  liveLocation={
                    liveLocationsByJourneyId[booking.journeyId] ??
                    fetchedTracking[booking.journeyId] ??
                    null
                  }
                  chatActive={chatTarget?.id === booking.id}
                  onRequestCancel={setCancelTarget}
                  onToggleChat={(target) =>
                    setChatTarget((prev) =>
                      prev?.id === target.id ? null : target,
                    )
                  }
                  onOpenSafety={handleOpenSafety}
                />
              ))}
            </div>
          )}
        </PageContainer>
      </main>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        description={
          cancelTarget
            ? `Cancel your booking on ${cancelTarget.serviceName} (${cancelTarget.pickupName} → ${cancelTarget.destinationName})? Eligible refunds follow ISHAARA cancellation policy.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        tone="danger"
        busy={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget || cancelling) return;
          setCancelling(true);
          void cancelBooking(cancelTarget.id, 'Cancelled by passenger from My Rides')
            .then((res) => {
              if (res.ok) {
                setTab('PAST');
                setCancelTarget(null);
              }
            })
            .finally(() => setCancelling(false));
        }}
      />

      <TravelSafetyBottomSheet
        open={safetySheetOpen}
        booking={safetyBooking}
        liveLocationSharingActive={liveLocationSharingActive}
        onClose={() => setSafetySheetOpen(false)}
        onConfirmTriggerSos={handleTriggerSos}
        onShareLocation={toggleLiveLocationSharing}
        onSubmitReport={async (category, description, bookingId) => {
          const res = await createSupportTicket({
            category: 'SAFETY_INCIDENT',
            priority: 'HIGH',
            subject: category.slice(0, 150),
            description,
            ...(bookingId ? { bookingId } : {}),
          });
          return { ok: res.ok, errorMessage: res.errorMessage };
        }}
      />
    </PassengerAppShell>
  );
}
