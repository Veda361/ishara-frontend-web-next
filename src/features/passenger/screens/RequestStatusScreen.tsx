'use client';

import { useEffect, useState } from 'react';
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
import { GoogleMapView, type MapMarkerInput } from '@/components/maps/GoogleMapView';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { BookingChatPanel } from '../components/BookingChatPanel';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { RequestTimeline as RideRequestTimeline } from '../components/RequestTimeline';
import { usePassenger } from '../hooks/usePassenger';

export function RequestStatusScreen({ requestId }: { requestId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { user } = useAuthSession();
  const {
    failedAttempt,
    liveLocationsByJourneyId,
    getBookingByRequestId,
    refreshBookingById,
    cancelBooking,
    getRideById,
    retryFailedRideRequest,
  } = usePassenger();

  const [retrying, setRetrying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  useEffect(() => {
    if (!guard.authorized || requestId.startsWith('failed-')) return;
    const controller = new AbortController();
    void refreshBookingById(requestId, controller.signal);
    return () => controller.abort();
  }, [guard.authorized, requestId, refreshBookingById]);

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

  // Screen 11 / 6: Request Failed
  if (isFailureView) {
    const handleRetry = async () => {
      if (retrying) return;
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
                <RideRequestTimeline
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
                        {failedRide.driverName} •{' '}
                        {failedRide.driverRating !== null
                          ? `★ ${failedRide.driverRating.toFixed(1)} (${failedRide.reviewCount})`
                          : failedRide.providerType}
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
  const liveLoc = liveLocationsByJourneyId[booking.journeyId];
  const bookedRide = getRideById(booking.rideId);
  const trackingMarkers: MapMarkerInput[] = [
    {
      id: 'booking-pickup',
      latitude: booking.pickupCoordinates.latitude,
      longitude: booking.pickupCoordinates.longitude,
      title: booking.pickupName,
      label: 'P',
      kind: 'pickup',
    },
    {
      id: 'booking-dropoff',
      latitude: booking.dropoffCoordinates.latitude,
      longitude: booking.dropoffCoordinates.longitude,
      title: booking.destinationName,
      label: 'D',
      kind: 'destination',
    },
    ...(liveLoc
      ? [
          {
            id: `driver-${liveLoc.driverId}`,
            latitude: liveLoc.latitude,
            longitude: liveLoc.longitude,
            title: 'Live Driver Location',
            kind: 'driver' as const,
          },
        ]
      : []),
  ];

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
              {isDriverAccepted ? '● Driver Accepted' : 'Pending Driver Acceptance'}
            </span>
          </div>

          <section
            className={commonStyles.card}
            style={{ textAlign: 'center', padding: '24px 20px' }}
          >
            <div
              style={{
                width: '62px',
                height: '62px',
                margin: '0 auto 12px',
                borderRadius: '999px',
                backgroundColor: '#e7f8ef',
                color: '#16a765',
                border: '6px solid #f0fdf6',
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
                : 'Ride request sent!'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.9375rem', color: '#777b9b' }}>
              {isDriverAccepted
                ? 'Driver accepted your request! Proceed to fare payment or track your pickup.'
                : "We've sent your ride request to the driver. You'll be notified once they respond."}
            </p>

            {/* Timeline */}
            <div style={{ marginTop: '22px', textAlign: 'left' }}>
              <RideRequestTimeline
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
                    {booking.driverRating !== null
                      ? `${booking.driverRating.toFixed(1)} (${booking.reviewCount})`
                      : booking.providerType === 'AGENCY'
                        ? 'Agency Ride'
                        : 'Individual Ride'}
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
                    ? 'Awaiting Driver Acceptance'
                    : '● Driver Accepted'}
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
                    {liveLoc?.approximateEta
                      ? ` · Live ETA ~${Math.max(1, Math.round(liveLoc.approximateEta.estimatedDurationSeconds / 60))} min`
                      : ''}
                  </p>
                </div>
              </div>

              <div style={{ marginTop: '14px' }}>
                <GoogleMapView
                  markers={trackingMarkers}
                  routePath={bookedRide?.routeGeometry?.coordinates}
                  height={200}
                  ariaLabel="Booking pickup, destination, and live driver map"
                />
              </div>
            </div>

            {booking.backendStatus === 'PENDING' ? (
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
                  Seats held until {new Date(booking.expiresAtIso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}. Waiting for live driver acceptance via Socket.IO / polling.
                </span>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => {
                    setCancelling(true);
                    void cancelBooking(booking.id, 'Cancelled while pending acceptance').finally(
                      () => setCancelling(false),
                    );
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: '1px solid #fecdd3',
                    backgroundColor: '#fff3f4',
                    color: '#ef3548',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Request'}
                </button>
              </div>
            ) : null}

            {booking.backendStatus === 'ACCEPTED' && booking.paymentStatus !== 'PAID' ? (
              <div style={{ marginTop: '16px' }}>
                <Link
                  href={APP_ROUTES.passenger.fare(booking.id)}
                  className={commonStyles.primaryCta}
                >
                  <span>Proceed to Fare &amp; Razorpay Payment</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            ) : null}

            {user?.id &&
            (booking.backendStatus === 'ACCEPTED' ||
              booking.backendStatus === 'CONFIRMED') ? (
              <div style={{ marginTop: '16px', textAlign: 'left' }}>
                <BookingChatPanel
                  bookingId={booking.id}
                  currentUserId={user.id}
                  driverName={booking.driverName}
                />
              </div>
            ) : null}

            <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
              >
                <span>View Status</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>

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
