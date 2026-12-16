'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Clock,
  Map as MapIcon,
  Route,
  Star,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { RouteStopsMap } from '../components/RouteStopsMap';
import { usePassenger } from '../hooks/usePassenger';

export function RouteStopsScreen({ rideId }: { rideId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { getRideById, fetchRideById, requestRide, liveLocationsByJourneyId } =
    usePassenger();
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const cachedRide = getRideById(rideId);

  useEffect(() => {
    if (!guard.authorized || cachedRide) return;
    const controller = new AbortController();
    setLoadingRoute(true);
    void fetchRideById(rideId, controller.signal).finally(() => {
      if (!controller.signal.aborted) {
        setLoadingRoute(false);
      }
    });
    return () => controller.abort();
  }, [guard.authorized, cachedRide, fetchRideById, rideId]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Route & Stops" />;
  }

  const ride = cachedRide;
  if (!ride && loadingRoute) {
    return (
      <PassengerAppShell activeTab="explore">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card}>
              <p>Loading route schedule...</p>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }
  if (!ride) {
    return (
      <PassengerAppShell activeTab="explore">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card}>
              <p>Ride route could not be found.</p>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const eligible = ride.availableSeats > 0 && ride.status !== 'FULL';

  const handleRequest = async () => {
    if (!eligible || submitting) return;
    setSubmitting(true);
    const res = await requestRide(ride);
    setSubmitting(false);
    if (!res.ok || !res.booking) {
      router.push(
        APP_ROUTES.passenger.requestStatus(
          res.failedRequestId ?? `failed-${ride.id}`,
        ),
      );
      return;
    }
    router.push(APP_ROUTES.passenger.requestStatus(res.booking.requestId));
  };

  return (
    <PassengerAppShell activeTab="explore">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.rideDetails(ride.id))}
                className={commonStyles.backBtn}
                aria-label="Back to Ride Details"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>Route &amp; Stops</h1>
                <p className={commonStyles.pageSubtitle}>
                  {ride.serviceName} · Full Campus Corridor
                </p>
              </div>
            </div>
          </div>

          <RouteStopsMap
            stops={ride.stops}
            hasLiveTracking={
              ride.hasLiveTracking || Boolean(liveLocationsByJourneyId[ride.id])
            }
            routeGeometry={ride.routeGeometry ?? null}
            liveLocation={liveLocationsByJourneyId[ride.id] ?? null}
            onSelectStop={setSelectedStopId}
          />

          <section className={commonStyles.card}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800 }}>
                Stops Details
              </h2>
              <span className={commonStyles.pillViolet}>
                <MapIcon size={13} aria-hidden="true" />
                {ride.stops.length} Stops
              </span>
            </div>

            <div
              style={{
                position: 'relative',
                paddingLeft: '26px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '7px',
                  top: '12px',
                  bottom: '12px',
                  width: '3px',
                  background:
                    'linear-gradient(180deg, #16a765 0%, #4035f5 55%, #ef3548 100%)',
                }}
                aria-hidden="true"
              />
              {ride.stops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === ride.stops.length - 1;
                const dotColor = isFirst
                  ? '#16a765'
                  : isLast
                    ? '#ef3548'
                    : '#4035f5';
                const highlighted = selectedStopId === stop.stopId;
                return (
                  <div
                    key={stop.stopId}
                    style={{
                      position: 'relative',
                      padding: highlighted ? '8px 10px' : '2px 0',
                      borderRadius: '10px',
                      backgroundColor: highlighted ? '#f2f3ff' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: '-26px',
                        width: '16px',
                        height: '16px',
                        borderRadius: '999px',
                        backgroundColor: '#ffffff',
                        border: `4px solid ${dotColor}`,
                      }}
                      aria-hidden="true"
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#11152f' }}>{stop.stopName}</strong>
                        <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                          {stop.arrivalTimeLabel}
                        </span>
                        {stop.boardingRole === 'BOARD_HERE' ? (
                          <span className={commonStyles.pillGreen}>Board here</span>
                        ) : stop.boardingRole === 'DROP_HERE' ? (
                          <span className={commonStyles.pillRed}>Drop here</span>
                        ) : null}
                      </div>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
                        {stop.locationLabel}
                      </p>
                    </div>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#777b9b', flexShrink: 0 }}>
                      {stop.offsetLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bottom Vehicle Strip + Request CTA */}
          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Image
                  src={ride.vehicleImage}
                  alt={ride.serviceName}
                  width={56}
                  height={42}
                  style={{ borderRadius: '10px', objectFit: 'cover' }}
                />
                <div>
                  <strong style={{ color: '#11152f' }}>{ride.serviceName}</strong>
                  <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                    {ride.driverName} •{' '}
                    <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                    {ride.driverRating !== null
                      ? `${ride.driverRating.toFixed(1)} (${ride.reviewCount})`
                      : ride.providerType === 'AGENCY'
                        ? ride.agencyDisplayName ?? 'Agency Shuttle'
                        : 'Verified Driver'}
                  </p>
                </div>
              </div>
              <span className={commonStyles.pillGreen}>● Active</span>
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
                <p style={{ margin: 0, fontWeight: 800 }}>
                  <Clock size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  ~{ride.estimatedDurationMin} min
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Total Duration
                </p>
              </div>
              <div>
                <p style={{ margin: 0, fontWeight: 800 }}>
                  <Route size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  {ride.totalDistanceKm} km
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Distance
                </p>
              </div>
              <div>
                <p style={{ margin: 0, fontWeight: 800 }}>
                  <Armchair size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  {ride.availableSeats} / {ride.totalSeats}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Seats Left
                </p>
              </div>
            </div>

            {eligible ? (
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleRequest()}
                  className={commonStyles.primaryCta}
                >
                  <span>{submitting ? 'Sending Request...' : 'Request Ride'}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

