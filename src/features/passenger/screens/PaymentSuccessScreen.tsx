'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Hash,
  IndianRupee,
  Star,
  Ticket,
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

export function PaymentSuccessScreen({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { getBookingById, refreshBookingById } = usePassenger();

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshBookingById(bookingId, controller.signal);
    return () => controller.abort();
  }, [guard.authorized, bookingId, refreshBookingById]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Payment Confirmation" />;
  }

  const booking = getBookingById(bookingId);
  if (!booking || booking.paymentStatus !== 'PAID') {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Payment Not Yet Verified
              </h1>
              <p style={{ margin: '0 0 18px', color: '#777b9b' }}>
                Confirmation receipt is displayed only after payment verification
                completes.
              </p>
              <Link
                href={
                  booking
                    ? APP_ROUTES.passenger.payment(booking.id)
                    : APP_ROUTES.passenger.myRides
                }
                className={commonStyles.primaryCta}
                style={{ maxWidth: '260px', margin: '0 auto' }}
              >
                {booking ? 'Go to Payment' : 'Open My Rides'}
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <button
              type="button"
              onClick={() => router.push(APP_ROUTES.passenger.myRides)}
              className={commonStyles.backBtn}
              aria-label="Back to My Rides"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          </div>

          <section
            className={commonStyles.card}
            style={{ textAlign: 'center', padding: '28px 20px' }}
          >
            {/* Success Badge */}
            <div
              style={{
                width: '74px',
                height: '74px',
                margin: '0 auto 14px',
                borderRadius: '999px',
                backgroundColor: '#16a765',
                color: '#ffffff',
                boxShadow: '0 0 0 12px #e7f8ef',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              <Check size={34} strokeWidth={3} />
            </div>

            <h1 style={{ margin: '8px 0 4px', fontSize: '1.625rem', fontWeight: 800, color: '#11152f' }}>
              Payment Successful!
            </h1>
            <p style={{ margin: 0, fontSize: '0.95rem', color: '#777b9b' }}>
              Your ride has been confirmed.
            </p>

            {/* Ride Confirmation Card */}
            <div
              className={commonStyles.card}
              style={{ marginTop: '20px', textAlign: 'left', backgroundColor: '#fafbff' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <Image
                    src={booking.vehicleImage}
                    alt={booking.serviceName}
                    width={64}
                    height={46}
                    style={{ borderRadius: '10px', objectFit: 'cover' }}
                  />
                  <div>
                    <strong style={{ fontSize: '1.05rem', color: '#11152f' }}>
                      {booking.serviceName}
                    </strong>
                    <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                      {booking.driverName} •{' '}
                      <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                      {booking.driverRating !== null
                        ? `${booking.driverRating.toFixed(1)} (${booking.reviewCount})`
                        : booking.providerType === 'AGENCY'
                          ? 'Agency Ride'
                          : 'Verified Ride'}
                    </p>
                  </div>
                </div>
                <span className={commonStyles.pillGreen}>● Confirmed</span>
              </div>

              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #eef0fa' }}>
                <p style={{ margin: 0, fontWeight: 800 }}>
                  {booking.pickupName} → {booking.destinationName}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                  {booking.dateLabel} • {booking.departureTimeRangeLabel}
                </p>
              </div>
            </div>

            {/* Transaction Receipt Details */}
            <div
              className={commonStyles.card}
              style={{ marginTop: '14px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#777b9b', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Wallet size={15} color="#777b9b" aria-hidden="true" />
                    Total Paid
                  </span>
                  <strong style={{ fontSize: '1.125rem', color: '#11152f' }}>
                    {formatCurrencyInr(booking.fareBreakdown.totalInr, 2)}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#777b9b', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <CreditCard size={15} color="#777b9b" aria-hidden="true" />
                    Payment Method
                  </span>
                  <strong style={{ color: '#11152f' }}>
                    {(booking.latestPayment?.providerName ?? 'razorpay').toUpperCase()}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#777b9b', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <IndianRupee size={15} color="#777b9b" aria-hidden="true" />
                    Transaction ID
                  </span>
                  <strong style={{ color: '#11152f' }}>
                    {booking.transactionId ?? booking.latestPayment?.id ?? 'Verified'}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#777b9b', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Hash size={15} color="#777b9b" aria-hidden="true" />
                    Booking ID
                  </span>
                  <strong style={{ color: '#11152f' }}>
                    {booking.id}
                  </strong>
                </div>
              </div>
            </div>

            <div
              className={commonStyles.softLavenderCard}
              style={{ marginTop: '14px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px' }}
            >
              <Ticket size={20} color="#4035f5" style={{ flexShrink: 0 }} aria-hidden="true" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: '#11152f' }}>
                  Show this screen to the driver if needed.
                </strong>
                <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                  Booking reference saved in My Rides for this session.
                </span>
              </div>
            </div>

            <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
              >
                <span>View Ride Details</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href={APP_ROUTES.passenger.dashboard}
                className={commonStyles.outlineCta}
              >
                Back to Home
              </Link>
            </div>
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

