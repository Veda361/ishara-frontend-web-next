'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Bus,
  Check,
  Clock,
  Phone,
  Route,
  Star,
  Wallet,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';
import type { PassengerBooking } from '../types';

type MyRidesTab = 'UPCOMING' | 'ONGOING' | 'PAST';

const STEP_LABELS = [
  'Request sent',
  'Accepted',
  'Driver arriving',
  'In progress',
];

function getStepIndex(booking: PassengerBooking): number {
  if (booking.status === 'REQUEST_SENT') return 0;
  if (booking.status === 'DRIVER_ACCEPTED') return 1;
  if (booking.status === 'DRIVER_ARRIVING') return 2;
  if (booking.status === 'IN_PROGRESS' || booking.status === 'COMPLETED')
    return 3;
  return 0;
}

export function MyRidesScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    bookings,
    cancelBooking,
    advanceBookingStatus,
  } = usePassenger();

  const [tab, setTab] = useState<MyRidesTab>('UPCOMING');
  const [contactNotice, setContactNotice] = useState<string | null>(null);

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
                  Track requests, active trips, fare payments, and reviews
                </p>
              </div>
            </div>
          </div>

          {contactNotice ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {contactNotice}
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
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px 20px' }}>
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
              {activeList.map((booking) => {
                const stepIdx = getStepIndex(booking);
                const isCancelled = booking.status === 'CANCELLED';
                const isCompleted = booking.status === 'COMPLETED';
                const isPending = booking.status === 'REQUEST_SENT';

                return (
                  <article key={booking.id} className={commonStyles.card}>
                    {/* Card Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Image
                          src={booking.vehicleImage}
                          alt={booking.serviceName}
                          width={64}
                          height={46}
                          style={{ borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div>
                          <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800 }}>
                            {booking.serviceName}
                          </h2>
                          <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                            {booking.driverName} •{' '}
                            <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                            {booking.driverRating.toFixed(1)} ({booking.reviewCount})
                          </p>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span
                          className={
                            isPending
                              ? commonStyles.pillAmber
                              : isCancelled
                                ? commonStyles.pillRed
                                : commonStyles.pillGreen
                          }
                        >
                          {booking.status === 'REQUEST_SENT'
                            ? 'Pending'
                            : booking.status === 'DRIVER_ARRIVING'
                              ? '● Driver Arriving'
                              : booking.status === 'COMPLETED'
                                ? '● Completed'
                                : booking.status.replaceAll('_', ' ')}
                        </span>
                        <p style={{ margin: '6px 0 0', fontWeight: 800, fontSize: '1rem' }}>
                          {formatCurrencyInr(booking.fareBreakdown.baseFareInr)}
                        </p>
                      </div>
                    </div>

                    {/* Route & Departure */}
                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '10px',
                        borderTop: '1px solid #eef0fa',
                      }}
                    >
                      <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                        {booking.pickupName} → {booking.destinationName}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                        {booking.dateLabel} • {booking.departureTimeRangeLabel}
                      </p>
                    </div>

                    {/* 4-Step Progress Bar for Active Upcoming & Ongoing Rides */}
                    {tab !== 'PAST' ? (
                      <div
                        style={{
                          marginTop: '14px',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                          gap: '6px',
                          textAlign: 'center',
                        }}
                      >
                        {STEP_LABELS.map((label, idx) => {
                          const done = idx < stepIdx;
                          const current = idx === stepIdx;
                          return (
                            <div key={label} style={{ position: 'relative' }}>
                              <span
                                style={{
                                  width: '26px',
                                  height: '26px',
                                  margin: '0 auto 5px',
                                  borderRadius: '999px',
                                  backgroundColor:
                                    done || current ? '#4035f5' : '#e6e8f6',
                                  color:
                                    done || current ? '#ffffff' : '#777b9b',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                }}
                              >
                                {done ? (
                                  <Check size={13} aria-hidden="true" />
                                ) : current ? (
                                  '●'
                                ) : (
                                  ''
                                )}
                              </span>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: '0.72rem',
                                  fontWeight: current ? 800 : 600,
                                  color:
                                    done || current ? '#11152f' : '#777b9b',
                                }}
                              >
                                {label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          backgroundColor: '#f7f8ff',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          gap: '8px',
                          fontSize: '0.8125rem',
                        }}
                      >
                        <div>
                          <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
                            <Clock size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                            Duration
                          </span>
                          <strong>{booking.durationMin} min</strong>
                        </div>
                        <div>
                          <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
                            <Route size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                            Distance
                          </span>
                          <strong>{booking.distanceKm} km</strong>
                        </div>
                        <div>
                          <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
                            <Armchair size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                            Seats
                          </span>
                          <strong>{booking.seatsBooked}</strong>
                        </div>
                      </div>
                    )}

                    {/* State-Dependent Action Buttons */}
                    <div
                      style={{
                        marginTop: '14px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '10px',
                      }}
                    >
                      {isPending ? (
                        <button
                          type="button"
                          onClick={() => cancelBooking(booking.id)}
                          className={commonStyles.dangerOutlineCta}
                        >
                          Cancel Request
                        </button>
                      ) : null}

                      {(booking.status === 'DRIVER_ACCEPTED' ||
                        booking.status === 'DRIVER_ARRIVING' ||
                        booking.status === 'IN_PROGRESS') ? (
                        <button
                          type="button"
                          onClick={() =>
                            setContactNotice(
                              `Demo contact preview for ${booking.driverName} (${booking.serviceName}): Mock safety line ready.`,
                            )
                          }
                          className={commonStyles.outlineCta}
                        >
                          <Phone size={15} aria-hidden="true" />
                          <span>Contact Driver</span>
                        </button>
                      ) : null}

                      {tab !== 'PAST' && booking.paymentStatus !== 'PAID' && booking.status !== 'REQUEST_SENT' ? (
                        <Link
                          href={APP_ROUTES.passenger.fare(booking.id)}
                          className={commonStyles.primaryCta}
                        >
                          <Wallet size={15} aria-hidden="true" />
                          <span>Pay Fare</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      ) : null}

                      {isPending ? (
                        <Link
                          href={APP_ROUTES.passenger.requestStatus(
                            booking.requestId,
                          )}
                          className={commonStyles.primaryCta}
                        >
                          <span>View Status</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      ) : null}

                      {isCompleted && !booking.reviewSubmitted ? (
                        <Link
                          href={APP_ROUTES.passenger.review(booking.id)}
                          className={commonStyles.outlineCta}
                        >
                          <Star size={15} aria-hidden="true" />
                          <span>Rate Ride</span>
                        </Link>
                      ) : null}

                      {booking.status === 'IN_PROGRESS' ? (
                        <button
                          type="button"
                          onClick={() => {
                            advanceBookingStatus(booking.id, 'COMPLETED');
                            setTab('PAST');
                          }}
                          className={commonStyles.outlineCta}
                        >
                          Complete Demo Ride →
                        </button>
                      ) : null}

                      <Link
                        href={
                          booking.paymentStatus === 'PAID'
                            ? APP_ROUTES.passenger.paymentSuccess(booking.id)
                            : APP_ROUTES.passenger.rideRoute(booking.rideId)
                        }
                        className={commonStyles.outlineCta}
                      >
                        <span>View Details</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

