'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpDown,
  Building2,
  Clock,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { CAMPUS_STOPS, SUGGESTED_STOP_IDS } from '../data/campusCatalog';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';

export function StudentDashboardScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { state } = useAuthSession();
  const { searchQuery, bookings, updateSearchQuery, swapSearchStops } =
    usePassenger();

  if (!guard.authorized || !state.profile) {
    return (
      <AuthRouteGate
        guard={guard}
        targetName="Student Commute Dashboard"
      />
    );
  }

  const activeBooking = bookings.find(
    (b) =>
      b.status === 'REQUEST_SENT' ||
      b.status === 'DRIVER_ACCEPTED' ||
      b.status === 'DRIVER_ARRIVING' ||
      b.status === 'IN_PROGRESS',
  );

  const suggestedStops = SUGGESTED_STOP_IDS.map((id) =>
    CAMPUS_STOPS.find((s) => s.id === id),
  ).filter((s): s is NonNullable<typeof s> => Boolean(s));

  const handleQuickSuggestedStop = (stopId: string) => {
    const stop = CAMPUS_STOPS.find((s) => s.id === stopId);
    if (!stop) return;
    if (stop.id !== searchQuery.pickupId) {
      updateSearchQuery({
        destinationId: stop.id,
        destinationName: stop.name,
        destinationArea: stop.area,
        destinationCoordinates: {
          latitude: stop.latitude,
          longitude: stop.longitude,
        },
      });
    }
    router.push(APP_ROUTES.passenger.results);
  };

  return (
    <PassengerAppShell activeTab="home">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Hero Greeting + Campus Summary */}
          <section
            style={{
              background: 'linear-gradient(125deg, #4035f5 0%, #3025d9 70%, #5a52ff 100%)',
              borderRadius: '24px',
              padding: '24px',
              color: '#ffffff',
              boxShadow: '0 14px 30px rgba(64, 53, 245, 0.25)',
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 0.9fr)',
              gap: '20px',
              alignItems: 'center',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 11px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                <Building2 size={13} aria-hidden="true" />
                {state.profile.campus}
              </span>
              <h1
                style={{
                  margin: '10px 0 0',
                  fontSize: 'clamp(1.45rem, 3vw, 2rem)',
                  fontWeight: 800,
                }}
              >
                Hi {state.profile.fullName.split(' ')[0]}, ready to commute?
              </h1>
              <p
                style={{
                  margin: '6px 0 0',
                  fontSize: '0.92rem',
                  opacity: 0.9,
                  lineHeight: 1.5,
                }}
              >
                Search campus shuttles, track live arrival stops, and manage your
                daily bookings.
              </p>
            </div>

            <div
              style={{
                position: 'relative',
                minHeight: '130px',
                borderRadius: '18px',
                overflow: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <Image
                src="/images/passenger/bus-at-stop.png"
                alt="ISHAARA campus shuttle bus at stop"
                fill
                sizes="320px"
                style={{ objectFit: 'cover' }}
              />
            </div>
          </section>

          {/* Ride Search Card */}
          <section className={commonStyles.card} aria-labelledby="home-search-title">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <div>
                <h2
                  id="home-search-title"
                  style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800, color: '#11152f' }}
                >
                  Find Your Shuttle
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                  {searchQuery.dateLabel} • {searchQuery.timeSlotLabel}
                </p>
              </div>
              <Link
                href={APP_ROUTES.passenger.search}
                style={{ fontSize: '0.84375rem', fontWeight: 700, color: '#4035f5' }}
              >
                Edit stops &amp; time →
              </Link>
            </div>

            <div
              style={{
                position: 'relative',
                borderRadius: '16px',
                border: '1px solid #e2e5f3',
                backgroundColor: '#f7f8ff',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <Link
                href={APP_ROUTES.passenger.search}
                style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '999px',
                    border: '3px solid #4035f5',
                    backgroundColor: '#ffffff',
                    flexShrink: 0,
                  }}
                />
                <div>
                  <p style={{ margin: 0, fontSize: '0.72rem', fontWeight: 700, color: '#777b9b' }}>
                    PICKUP
                  </p>
                  <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#11152f' }}>
                    {searchQuery.pickupName}
                  </p>
                </div>
              </Link>

              <hr style={{ border: 0, borderTop: '1px dashed #d5d9f2', margin: 0 }} />

              <Link
                href={APP_ROUTES.passenger.search}
                style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '999px',
                    backgroundColor: '#ef3548',
                    flexShrink: 0,
                  }}
                />
                <div>
                  <p style={{ margin: 0, fontSize: '0.72rem', fontWeight: 700, color: '#777b9b' }}>
                    DESTINATION
                  </p>
                  <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#11152f' }}>
                    {searchQuery.destinationName}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={swapSearchStops}
                aria-label="Swap pickup and destination"
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1px solid #dce1f5',
                  backgroundColor: '#ffffff',
                  color: '#4035f5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 4px 10px rgba(17,21,47,0.08)',
                }}
              >
                <ArrowUpDown size={15} aria-hidden="true" />
              </button>
            </div>

            <div style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
              <Link
                href={APP_ROUTES.passenger.results}
                className={commonStyles.primaryCta}
              >
                <Search size={16} aria-hidden="true" />
                <span>Search Available Rides</span>
              </Link>
              <Link
                href={APP_ROUTES.passenger.search}
                className={commonStyles.outlineCta}
              >
                <Compass size={16} aria-hidden="true" />
                <span>All Campus Stops</span>
              </Link>
            </div>
          </section>

          {/* Active Ride Banner (if upcoming or ongoing) */}
          {activeBooking ? (
            <section
              className={commonStyles.card}
              aria-label="Current active shuttle booking"
              style={{ borderColor: '#c7ccf8', backgroundColor: '#fafbff' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <span className={commonStyles.pillViolet}>
                    <Clock size={12} aria-hidden="true" />
                    {activeBooking.status.replaceAll('_', ' ')}
                  </span>
                  <h2 style={{ margin: '6px 0 0', fontSize: '1.0625rem', fontWeight: 800 }}>
                    {activeBooking.serviceName} · {activeBooking.pickupName} →{' '}
                    {activeBooking.destinationName}
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                    {activeBooking.dateLabel} • {activeBooking.departureTimeRangeLabel} •{' '}
                    {formatCurrencyInr(activeBooking.fareBreakdown.totalInr)}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Link
                    href={APP_ROUTES.passenger.requestStatus(activeBooking.requestId)}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '12px',
                      backgroundColor: '#eef0ff',
                      color: '#3025d9',
                      fontWeight: 700,
                      fontSize: '0.84375rem',
                    }}
                  >
                    Track Status
                  </Link>
                  {activeBooking.paymentStatus !== 'PAID' ? (
                    <Link
                      href={APP_ROUTES.passenger.fare(activeBooking.id)}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '12px',
                        backgroundColor: '#4035f5',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.84375rem',
                      }}
                    >
                      Pay Fare →
                    </Link>
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}

          {/* Suggested Campus Stops */}
          <section className={commonStyles.card}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.0625rem', fontWeight: 800 }}>
              Popular Campus Destinations
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                gap: '10px',
              }}
            >
              {suggestedStops.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => handleQuickSuggestedStop(stop.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px',
                    borderRadius: '14px',
                    border: '1px solid #e6e8f6',
                    backgroundColor: '#fbfbff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <MapPin size={16} color="#4035f5" style={{ flexShrink: 0 }} aria-hidden="true" />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 800, fontSize: '0.875rem', color: '#11152f' }}>
                        {stop.name}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                        {stop.area}
                      </p>
                    </div>
                  </div>
                  <ArrowRight size={14} color="#777b9b" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          {/* Bottom Shortcuts */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            <Link
              href={APP_ROUTES.passenger.myRides}
              className={commonStyles.card}
              style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
            >
              <span
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  backgroundColor: '#eef0ff',
                  color: '#4035f5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-hidden="true"
              >
                <Ticket size={20} />
              </span>
              <div>
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>My Rides &amp; Passes</p>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                  {bookings.length} total booking(s)
                </p>
              </div>
            </Link>

            <Link
              href={APP_ROUTES.passenger.profile}
              className={commonStyles.card}
              style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
            >
              <span
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  backgroundColor: '#e7f8ef',
                  color: '#16a765',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-hidden="true"
              >
                <ShieldCheck size={20} />
              </span>
              <div>
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>Student Profile &amp; Safety</p>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                  {state.profile.studentId ? `ID: ${state.profile.studentId}` : state.profile.campus}
                </p>
              </div>
            </Link>
          </div>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

