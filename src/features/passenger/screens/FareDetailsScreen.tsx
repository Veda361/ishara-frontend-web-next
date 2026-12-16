'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Clock,
  Info,
  Route,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';

export function FareDetailsScreen({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { getBookingById, refreshBookingById } = usePassenger();
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshBookingById(bookingId, controller.signal);
    return () => controller.abort();
  }, [guard.authorized, bookingId, refreshBookingById]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Fare Details" />;
  }

  const booking = getBookingById(bookingId);
  if (!booking) {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Booking Not Found
              </h1>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Back to My Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const fare = booking.fareBreakdown;

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.back()}
                className={commonStyles.backBtn}
                aria-label="Go back"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>Fare Details</h1>
                <p className={commonStyles.pageSubtitle}>
                  Server-verified fare summary before checkout
                </p>
              </div>
            </div>
          </div>

          {/* Ride Summary Card */}
          <section className={commonStyles.card}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Image
                  src={booking.vehicleImage}
                  alt={booking.serviceName}
                  width={68}
                  height={48}
                  style={{ borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                />
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800 }}>
                    {booking.serviceName}
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                    {booking.driverName} •{' '}
                    <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                    {booking.driverRating !== null
                      ? `${booking.driverRating.toFixed(1)} (${booking.reviewCount})`
                      : booking.providerType === 'AGENCY'
                        ? 'Agency Driver'
                        : 'Individual Driver'}
                  </p>
                </div>
              </div>
              <span className={commonStyles.pillAmber}>Upcoming</span>
            </div>

            <div style={{ marginTop: '14px' }}>
              <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                {booking.pickupName} → {booking.destinationName}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                {booking.dateLabel} • {booking.departureTimeRangeLabel}
              </p>
            </div>

            <div
              style={{
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px solid #eef0fa',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '10px',
              }}
            >
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  <Clock size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Duration
                </p>
                <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                  {booking.durationMin} min
                </p>
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  <Route size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Distance
                </p>
                <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                  {booking.distanceKm} km
                </p>
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  <Armchair size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Seats
                </p>
                <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                  {booking.seatsBooked}
                </p>
              </div>
            </div>
          </section>

          {/* Fare Breakdown Card */}
          <section className={commonStyles.card}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800 }}>
                Fare Breakdown
              </h2>
              <button
                type="button"
                onClick={() => setShowFormula((p) => !p)}
                style={{
                  border: 0,
                  background: 'transparent',
                  color: '#4035f5',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                <Info size={14} aria-hidden="true" />
                <span>How fare is calculated?</span>
              </button>
            </div>

            {showFormula ? (
              <div
                className={commonStyles.feedbackBannerInfo}
                style={{ marginBottom: '12px' }}
              >
                Fare totals are computed authoritatively on the ISHAARA backend from per-seat fare, seats requested, and platform service fees.
              </div>
            ) : null}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ color: '#11152f' }}>Base Fare</strong>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    Fixed fare for this route ({booking.seatsBooked} seat)
                  </p>
                </div>
                <strong style={{ fontSize: '1rem' }}>
                  {formatCurrencyInr(fare.baseFareInr, 2)}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ color: '#11152f' }}>Convenience Fee</strong>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    Platform service fee
                  </p>
                </div>
                <strong style={{ fontSize: '1rem' }}>
                  {formatCurrencyInr(fare.convenienceFeeInr, 2)}
                </strong>
              </div>

              <div
                style={{
                  paddingTop: '12px',
                  borderTop: '1px solid #eef0fa',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong style={{ fontSize: '1.0625rem', color: '#11152f' }}>
                    Total Amount
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    Inclusive of all charges
                  </p>
                </div>
                <strong style={{ fontSize: '1.375rem', fontWeight: 800, color: '#11152f' }}>
                  {formatCurrencyInr(fare.totalInr, 2)}
                </strong>
              </div>
            </div>
          </section>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              backgroundColor: '#e7f8ef',
              border: '1px solid #b5ebd0',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              color: '#0d7a43',
            }}
          >
            <ShieldCheck size={20} aria-hidden="true" />
            <div>
              <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                Affordable campus commute
              </strong>
              <span style={{ fontSize: '0.8125rem' }}>
                Safe, reliable and student-friendly travel.
              </span>
            </div>
          </div>

          {booking.paymentStatus === 'PAID' ? (
            <Link
              href={APP_ROUTES.passenger.paymentSuccess(booking.id)}
              className={commonStyles.primaryCta}
            >
              <span>View Payment Receipt</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : booking.backendStatus === 'ACCEPTED' ? (
            <Link
              href={APP_ROUTES.passenger.payment(booking.id)}
              className={commonStyles.primaryCta}
            >
              <span>Proceed to Razorpay Checkout</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : (
            <div className={commonStyles.feedbackBannerInfo}>
              Payment unlocks once the driver accepts your request (current status: {booking.backendStatus}).
            </div>
          )}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

