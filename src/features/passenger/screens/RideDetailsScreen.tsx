'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  Heart,
  ImageIcon,
  Route,
  Share2,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { RouteStopsMap } from '../components/RouteStopsMap';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';

export function RideDetailsScreen({ rideId }: { rideId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    favoriteRideIds,
    getRideById,
    toggleFavoriteRide,
    requestRide,
  } = usePassenger();

  const [galleryIndex, setGalleryIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [failureSimulation, setFailureSimulation] = useState<
    'NONE' | 'NETWORK' | 'NO_SEATS' | 'EXPIRED' | 'DRIVER_REJECTED'
  >('NONE');

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Ride Details" />;
  }

  const ride = getRideById(rideId);

  if (!ride) {
    return (
      <PassengerAppShell activeTab="explore">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800 }}>
                Shuttle Ride Not Found
              </h1>
              <p style={{ margin: '0 0 16px', color: '#777b9b' }}>
                This shuttle may have finished its route or departed.
              </p>
              <Link
                href={APP_ROUTES.passenger.results}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '260px', margin: '0 auto' }}
              >
                Back to Available Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const isFav = favoriteRideIds.includes(ride.id);
  const eligibleToRequest = ride.availableSeats > 0 && ride.status !== 'FULL';
  const currentImg = ride.galleryImages[galleryIndex] ?? ride.vehicleImage;

  const handleRequestRide = async () => {
    if (submitting || !eligibleToRequest) return;
    setSubmitting(true);
    const res = await requestRide(
      ride,
      failureSimulation === 'NONE' ? undefined : failureSimulation,
    );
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
          {/* Header Actions */}
          <div className={commonStyles.headerRow}>
            <button
              type="button"
              onClick={() => router.back()}
              className={commonStyles.backBtn}
              aria-label="Go back"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => toggleFavoriteRide(ride.id)}
                className={commonStyles.backBtn}
                aria-label={isFav ? 'Remove from saved rides' : 'Save ride'}
                aria-pressed={isFav}
              >
                <Heart
                  size={18}
                  fill={isFav ? '#ef3548' : 'none'}
                  color={isFav ? '#ef3548' : '#11152f'}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() =>
                  setShareNote(
                    `Share link preview ready for ${ride.serviceName} (${ride.routeSummaryLabel}).`,
                  )
                }
                className={commonStyles.backBtn}
                aria-label="Share shuttle details"
              >
                <Share2 size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          {shareNote ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {shareNote}
            </div>
          ) : null}

          {/* Vehicle Gallery Hero */}
          <section className={commonStyles.card} style={{ padding: '12px' }}>
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '220px',
                borderRadius: '16px',
                overflow: 'hidden',
                backgroundColor: '#f2f3ff',
              }}
            >
              <Image
                src={currentImg}
                alt={`${ride.serviceName} gallery image ${galleryIndex + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, 880px"
                style={{ objectFit: 'cover' }}
                priority
              />
              {ride.galleryImages.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setGalleryIndex((idx) => (idx + 1) % ride.galleryImages.length)
                  }
                  style={{
                    position: 'absolute',
                    right: '12px',
                    bottom: '12px',
                    padding: '5px 11px',
                    borderRadius: '999px',
                    border: 0,
                    backgroundColor: 'rgba(17, 21, 47, 0.72)',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <ImageIcon size={13} aria-hidden="true" />
                  <span>
                    {galleryIndex + 1} / {ride.galleryImages.length}
                  </span>
                </button>
              ) : null}
            </div>
          </section>

          {/* Service Summary & Statistics */}
          <section className={commonStyles.card}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
                  {ride.serviceName}
                </h1>
                <div
                  style={{
                    marginTop: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    fontSize: '0.875rem',
                    color: '#777b9b',
                  }}
                >
                  <span>{ride.driverName}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#11152f', fontWeight: 700 }}>
                    <Star size={14} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
                    {ride.driverRating.toFixed(1)} ({ride.reviewCount})
                  </span>
                  <span className={commonStyles.pillGreen}>
                    ● {ride.status === 'ACTIVE' ? 'Active' : 'Starting Soon'}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: '1.625rem', fontWeight: 800, color: '#11152f' }}>
                  {formatCurrencyInr(ride.fareInr)}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  per ride
                </p>
              </div>
            </div>

            <div
              style={{
                marginTop: '16px',
                paddingTop: '14px',
                borderTop: '1px solid #eef0fa',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '10px',
              }}
            >
              <div>
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Clock size={15} color="#4035f5" aria-hidden="true" />
                  {ride.arrivalLabel}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
                  Arrival
                </p>
              </div>

              <div>
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Armchair size={15} color="#4035f5" aria-hidden="true" />
                  {ride.availableSeats} / {ride.totalSeats}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
                  Seats left
                </p>
              </div>

              <div>
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Route size={15} color="#4035f5" aria-hidden="true" />
                  {ride.totalDistanceKm} km
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
                  Distance ({ride.estimatedDurationMin} min)
                </p>
              </div>
            </div>
          </section>

          {/* Conditional Trust Indicators */}
          {ride.trustIndicators ? (
            <section
              className={commonStyles.card}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '12px',
              }}
              aria-label="Service reliability indicators"
            >
              {ride.trustIndicators.safeVerifiedBy ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <ShieldCheck size={18} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, fontSize: '0.84375rem' }}>
                      Safe &amp; Verified
                    </p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                      {ride.trustIndicators.safeVerifiedBy}
                    </p>
                  </div>
                </div>
              ) : null}

              {ride.trustIndicators.studentsPreferred ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <Users size={18} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, fontSize: '0.84375rem' }}>
                      Students Preferred
                    </p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                      Regular service
                    </p>
                  </div>
                </div>
              ) : null}

              {ride.trustIndicators.punctualityLabel ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <Clock size={18} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, fontSize: '0.84375rem' }}>
                      On Time
                    </p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                      {ride.trustIndicators.punctualityLabel}
                    </p>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Route & Stops Timeline + Compact Map */}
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
                Route &amp; Stops
              </h2>
              <Link
                href={APP_ROUTES.passenger.rideRoute(ride.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '0.84375rem',
                  fontWeight: 700,
                  color: '#4035f5',
                }}
              >
                <span>See Full Route</span>
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div style={{ position: 'relative', paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '16px' }}>
              <span
                style={{
                  position: 'absolute',
                  left: '6px',
                  top: '10px',
                  bottom: '10px',
                  width: '3px',
                  background: 'linear-gradient(180deg, #16a765 0%, #4035f5 55%, #ef3548 100%)',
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
                return (
                  <div
                    key={stop.stopId}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: '-24px',
                        width: '15px',
                        height: '15px',
                        borderRadius: '999px',
                        backgroundColor: '#ffffff',
                        border: `4px solid ${dotColor}`,
                      }}
                      aria-hidden="true"
                    />
                    <div>
                      <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                        {stop.stopName}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                        {stop.arrivalTimeLabel}
                      </p>
                    </div>
                    {stop.isCurrentStop ? (
                      <span className={commonStyles.pillGreen}>Currently here</span>
                    ) : (
                      <span style={{ fontSize: '0.8125rem', color: '#777b9b', fontWeight: 600 }}>
                        • {stop.offsetLabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <RouteStopsMap
              stops={ride.stops}
              hasLiveTracking={ride.hasLiveTracking}
              compact
            />
          </section>

          {/* Optional Failure Mode Switcher for Testing Screen 11 */}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '14px',
              backgroundColor: '#ffffff',
              border: '1px dashed #d5d9f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              fontSize: '0.78rem',
              color: '#777b9b',
            }}
          >
            <span>Request Outcome Preview (Mock QA):</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(
                [
                  ['NONE', 'Normal Send'],
                  ['DRIVER_REJECTED', 'Simulate Driver Rejection'],
                  ['NETWORK', 'Simulate Network Failure'],
                  ['NO_SEATS', 'Simulate Full Bus'],
                  ['EXPIRED', 'Simulate Expired Ride'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFailureSimulation(mode)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #d5dafc',
                    backgroundColor:
                      failureSimulation === mode ? '#4035f5' : '#f7f8ff',
                    color: failureSimulation === mode ? '#ffffff' : '#3025d9',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary CTA (Eligible only) */}
          {eligibleToRequest ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleRequestRide()}
              className={commonStyles.primaryCta}
            >
              <span>{submitting ? 'Sending Ride Request...' : 'Request Ride'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <div className={commonStyles.feedbackBannerError}>
              This shuttle is currently full and not accepting new requests.
            </div>
          )}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

