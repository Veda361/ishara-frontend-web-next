'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Route,
  Send,
  Star,
  X,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { RequestTimeline } from '../components/RequestTimeline';
import { usePassenger } from '../hooks/usePassenger';

export function RequestStatusScreen({ requestId }: { requestId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    failedAttempt,
    getBookingByRequestId,
    getRideById,
    retryFailedRideRequest,
    advanceBookingStatus,
  } = usePassenger();

  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Ride Request Status" />;
  }

  const booking = getBookingByRequestId(requestId);
  const isFailureView =
    !booking && (requestId.startsWith('failed-') || failedAttempt !== null);
  const failedRide = isFailureView
    ? getRideById(
        failedAttempt?.rideId ?? requestId.replace(/^failed-/, ''),
      )
    : null;

  // Screen 11: Request Failed
  if (isFailureView) {
    const handleRetry = async () => {
      setRetrying(true);
      setRetryError(null);
      const res = await retryFailedRideRequest();
      setRetrying(false);

      if (!res.ok || !res.booking) {
        setRetryError(
          res.errorMessage ?? 'Unable to resend ride request. Please try again.',
        );
        return;
      }

      router.replace(APP_ROUTES.passenger.requestStatus(res.booking.requestId));
    };

    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <div className={commonStyles.headerRow}>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    failedRide
                      ? APP_ROUTES.passenger.rideDetails(failedRide.id)
                      : APP_ROUTES.passenger.results,
                  )
                }
                className={commonStyles.backBtn}
                aria-label="Back to Ride Details"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <span className={commonStyles.pillRed}>Request Failed</span>
            </div>

            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '24px 20px' }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  margin: '0 auto 12px',
                  borderRadius: '999px',
                  backgroundColor: '#fef2f2',
                  color: '#ef3548',
                  border: '6px solid #fee2e2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-hidden="true"
              >
                <X size={28} />
              </div>

              {failedRide ? (
                <div style={{ maxWidth: '280px', margin: '0 auto 12px', borderRadius: '14px', overflow: 'hidden' }}>
                  <Image
                    src={failedRide.vehicleImage}
                    alt={failedRide.serviceName}
                    width={320}
                    height={150}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </div>
              ) : null}

              <h1 style={{ margin: '6px 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>
                Request failed
              </h1>
              <p style={{ margin: 0, color: '#777b9b' }}>
                We couldn&apos;t send your ride request. Please try again.
              </p>

              <div style={{ marginTop: '20px', textAlign: 'left' }}>
                <RequestTimeline
                  status="REQUEST_FAILED"
                  requestedAtLabel="Just now"
                />
              </div>

              <div
                className={commonStyles.feedbackBannerError}
                role="alert"
                style={{
                  marginTop: '18px',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block' }}>
                    Unable to send request
                  </strong>
                  <span>
                    {retryError ??
                      failedAttempt?.reason ??
                      'Please check your internet connection and try again. If the problem persists, contact support.'}
                  </span>
                </div>
              </div>

              {failedRide ? (
                <div
                  className={commonStyles.card}
                  style={{
                    marginTop: '16px',
                    textAlign: 'left',
                    backgroundColor: '#fafbff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ color: '#11152f' }}>
                        {failedRide.serviceName}
                      </strong>
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                        {failedRide.driverName} • ★ {failedRide.driverRating.toFixed(1)} ({failedRide.reviewCount})
                      </p>
                    </div>
                    <span className={commonStyles.pillGreen}>● Active</span>
                  </div>
                  <p style={{ margin: '10px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                    {failedRide.routeSummaryLabel} (~{failedRide.estimatedDurationMin} min · {failedRide.totalDistanceKm} km)
                  </p>
                </div>
              ) : null}

              <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  disabled={retrying}
                  onClick={() => void handleRetry()}
                  className={commonStyles.primaryCta}
                >
                  {retrying ? 'Retrying Request...' : 'Try Again'}
                </button>
                <Link
                  href={
                    failedRide
                      ? APP_ROUTES.passenger.rideDetails(failedRide.id)
                      : APP_ROUTES.passenger.results
                  }
                  className={commonStyles.outlineCta}
                >
                  Back to Ride Details
                </Link>
              </div>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  if (!booking) {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Ride Request Not Found
              </h1>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Open My Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const isDriverAccepted =
    booking.status === 'DRIVER_ACCEPTED' ||
    booking.status === 'DRIVER_ARRIVING' ||
    booking.status === 'IN_PROGRESS' ||
    booking.status === 'COMPLETED';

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
            <span
              className={
                isDriverAccepted
                  ? commonStyles.pillGreen
                  : commonStyles.pillAmber
              }
            >
              {isDriverAccepted ? 'Driver Accepted' : 'Pending Driver Approval'}
            </span>
          </div>

          <section
            className={commonStyles.card}
            style={{ textAlign: 'center', padding: '24px 20px' }}
          >
            {/* Dynamic Status Hero (Screen 9 Requesting vs Screen 10 Confirmed by Driver) */}
            <div
              style={{
                width: '60px',
                height: '60px',
                margin: '0 auto 12px',
                borderRadius: '999px',
                backgroundColor: isDriverAccepted ? '#e7f8ef' : '#eef0ff',
                color: isDriverAccepted ? '#16a765' : '#4035f5',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              {isDriverAccepted ? <Check size={28} /> : <Send size={24} />}
            </div>

            <div style={{ maxWidth: '300px', margin: '0 auto 12px', borderRadius: '14px', overflow: 'hidden' }}>
              <Image
                src={booking.vehicleImage}
                alt={booking.serviceName}
                width={340}
                height={160}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>

            <h1 style={{ margin: '6px 0 4px', fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
              {isDriverAccepted
                ? 'Ride request confirmed!'
                : 'Requesting your ride...'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.9375rem', color: '#777b9b' }}>
              {isDriverAccepted
                ? 'Your driver accepted this request. Proceed to fare payment or track your pickup.'
                : "We've sent your ride request to the driver. You'll be notified once they respond."}
            </p>

            {/* Timeline */}
            <div style={{ marginTop: '22px', textAlign: 'left' }}>
              <RequestTimeline
                status={booking.status}
                requestedAtLabel={booking.requestedAtLabel}
              />
            </div>

            {/* Ride Info Card */}
            <div
              className={commonStyles.card}
              style={{
                marginTop: '20px',
                textAlign: 'left',
                backgroundColor: '#fafbff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ color: '#11152f', fontSize: '1rem' }}>
                    {booking.serviceName}
                  </strong>
                  <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                    {booking.driverName} •{' '}
                    <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                    {booking.driverRating.toFixed(1)} ({booking.reviewCount})
                  </p>
                </div>
                <span
                  className={
                    isDriverAccepted
                      ? commonStyles.pillGreen
                      : commonStyles.pillAmber
                  }
                >
                  {booking.status === 'REQUEST_SENT'
                    ? 'Awaiting Driver'
                    : booking.status.replaceAll('_', ' ')}
                </span>
              </div>

              <div
                style={{
                  marginTop: '12px',
                  paddingTop: '10px',
                  borderTop: '1px solid #eef0fa',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '10px',
                  fontSize: '0.84375rem',
                }}
              >
                <div>
                  <Clock size={14} style={{ verticalAlign: 'middle', marginRight: '5px', color: '#777b9b' }} />
                  <strong>{booking.dateLabel}</strong>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    {booking.departureTimeRangeLabel}
                  </p>
                </div>
                <div>
                  <Route size={14} style={{ verticalAlign: 'middle', marginRight: '5px', color: '#777b9b' }} />
                  <strong>
                    {booking.pickupName} → {booking.destinationName}
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    ~{booking.durationMin} min ({booking.distanceKm} km)
                  </p>
                </div>
              </div>
            </div>

            {/* Mock Driver Acceptance Trigger for QA Testing */}
            {booking.status === 'REQUEST_SENT' ? (
              <div
                style={{
                  marginTop: '14px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  backgroundColor: '#f7f8ff',
                  border: '1px dashed #c7ccf8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '0.8125rem',
                }}
              >
                <span style={{ color: '#5d6480' }}>
                  Mock Adapter: Request is pending driver approval.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    advanceBookingStatus(booking.id, 'DRIVER_ACCEPTED')
                  }
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: 0,
                    backgroundColor: '#16a765',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Simulate Driver Acceptance
                </button>
              </div>
            ) : null}

            {/* Primary & Secondary Actions */}
            <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isDriverAccepted && booking.paymentStatus !== 'PAID' ? (
                <Link
                  href={APP_ROUTES.passenger.fare(booking.id)}
                  className={commonStyles.primaryCta}
                >
                  <span>Proceed to Fare &amp; Payment</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href={APP_ROUTES.passenger.myRides}
                  className={commonStyles.primaryCta}
                >
                  <span>View Status</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              )}

              <Link
                href={APP_ROUTES.passenger.dashboard}
                className={commonStyles.outlineCta}
              >
                Go to Home
              </Link>
            </div>
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

