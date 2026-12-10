'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Clock,
  Edit2,
  Lightbulb,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { RideCard } from '../components/RideCard';
import { usePassenger } from '../hooks/usePassenger';
import {
  filterAndSortRides,
  passengerService,
} from '../services/passengerService';
import type {
  AvailableRide,
  RideFilterChip,
  RideSearchErrorKind,
  RideSortOption,
} from '../types';

export function RideResultsScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { searchQuery, swapSearchStops } = usePassenger();

  const [loadState, setLoadState] = useState<
    'LOADING' | 'READY' | 'EMPTY' | 'ERROR'
  >('LOADING');
  const [rides, setRides] = useState<AvailableRide[]>([]);
  const [errorInfo, setErrorInfo] = useState<{
    kind: RideSearchErrorKind;
    message: string;
  } | null>(null);
  const [filterChip, setFilterChip] = useState<RideFilterChip>('ALL');
  const [sortBy, setSortBy] = useState<RideSortOption>('NEAREST');
  const [qaScenario, setQaScenario] = useState<
    'NORMAL' | 'EMPTY' | 'NETWORK_ERROR' | 'SERVER_ERROR'
  >('NORMAL');
  const [searchTriggerCount, setSearchTriggerCount] = useState(0);

  const runSearch = useCallback(
    async (signal: AbortSignal) => {
      setLoadState('LOADING');
      setErrorInfo(null);

      const res = await passengerService.searchAvailableRides(searchQuery, {
        simulateEmpty: qaScenario === 'EMPTY',
        simulateNetworkError: qaScenario === 'NETWORK_ERROR',
        simulateServerError: qaScenario === 'SERVER_ERROR',
        signal,
      });

      if (signal.aborted) return;

      if (!res.ok) {
        setLoadState('ERROR');
        setErrorInfo({
          kind: res.errorKind ?? 'SERVER_ERROR',
          message:
            res.errorMessage ??
            'Could not load shuttle results. Please try again.',
        });
        return;
      }

      setRides(res.rides);
      setLoadState(res.rides.length === 0 ? 'EMPTY' : 'READY');
    },
    [qaScenario, searchQuery],
  );

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void runSearch(controller.signal);
    return () => controller.abort();
  }, [guard.authorized, runSearch, searchTriggerCount]);

  const visibleRides = useMemo(
    () => filterAndSortRides(rides, filterChip, sortBy),
    [rides, filterChip, sortBy],
  );

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Available Rides" />;
  }

  return (
    <PassengerAppShell activeTab="explore">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header */}
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.search)}
                className={commonStyles.backBtn}
                aria-label="Back to Search"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>
                  {loadState === 'LOADING' ? 'Find a Ride' : 'Search Results'}
                </h1>
                <p className={commonStyles.pageSubtitle}>
                  {searchQuery.pickupName} → {searchQuery.destinationName}
                </p>
              </div>
            </div>
          </div>

          {/* Route Summary Box */}
          <section
            className={commonStyles.card}
            style={{ position: 'relative' }}
            aria-label="Active ride search summary"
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                    ● {searchQuery.pickupName}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    {searchQuery.pickupArea}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={swapSearchStops}
                  aria-label="Swap pickup and destination"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '999px',
                    border: '1px solid #e2e5f3',
                    backgroundColor: '#f7f8ff',
                    color: '#4035f5',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ArrowUpDown size={14} aria-hidden="true" />
                </button>

                <div>
                  <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                    ◆ {searchQuery.destinationName}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    {searchQuery.destinationArea}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  fontSize: '0.84375rem',
                  color: '#777b9b',
                }}
              >
                <span>
                  {searchQuery.dateLabel} • {searchQuery.timeSlotLabel}
                </span>
                <Link
                  href={APP_ROUTES.passenger.search}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: '#4035f5',
                    fontWeight: 700,
                  }}
                >
                  <Edit2 size={14} aria-hidden="true" />
                  <span>Edit</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Screen 4: Loading State ("Finding available rides...") */}
          {loadState === 'LOADING' ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '28px 20px' }}
              aria-busy="true"
            >
              <div
                style={{
                  maxWidth: '420px',
                  margin: '0 auto',
                  borderRadius: '18px',
                  overflow: 'hidden',
                }}
              >
                <Image
                  src="/images/passenger/bus-at-stop.png"
                  alt="Finding available campus shuttle buses"
                  width={576}
                  height={379}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
              <h2
                style={{
                  margin: '18px 0 4px',
                  fontSize: '1.375rem',
                  fontWeight: 800,
                  color: '#11152f',
                }}
              >
                Finding available rides...
              </h2>
              <p style={{ margin: 0, fontSize: '0.9375rem', color: '#777b9b' }}>
                We&apos;re checking nearby buses for you.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 56px)',
                  gap: '8px',
                  justifyContent: 'center',
                  margin: '16px auto',
                }}
                aria-hidden="true"
              >
                <span style={{ height: '6px', borderRadius: '999px', backgroundColor: '#4035f5' }} />
                <span style={{ height: '6px', borderRadius: '999px', backgroundColor: '#c7ccf8' }} />
                <span style={{ height: '6px', borderRadius: '999px', backgroundColor: '#e2e5f3' }} />
              </div>

              <div
                className={commonStyles.softLavenderCard}
                style={{
                  maxWidth: '460px',
                  margin: '12px auto 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '999px',
                    backgroundColor: '#e2e5fb',
                    color: '#4035f5',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Search size={18} aria-hidden="true" />
                </span>
                <div>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9375rem', color: '#11152f' }}>
                    This may take a few seconds.
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                    We&apos;re searching the best available options near you.
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          {/* Dedicated Error State (Distinct from No Rides Found) */}
          {loadState === 'ERROR' && errorInfo ? (
            <section
              className={commonStyles.card}
              role="alert"
              style={{ textAlign: 'center', padding: '28px 20px' }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  margin: '0 auto 12px',
                  borderRadius: '999px',
                  backgroundColor: '#fef2f2',
                  color: '#ef3548',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AlertTriangle size={26} aria-hidden="true" />
              </div>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                {errorInfo.kind === 'NETWORK_ERROR'
                  ? 'Network Connection Issue'
                  : errorInfo.kind === 'VALIDATION_ERROR'
                    ? 'Invalid Search Route'
                    : 'Ride Search Service Error'}
              </h2>
              <p
                style={{
                  margin: '6px auto 18px',
                  maxWidth: '420px',
                  fontSize: '0.9rem',
                  color: '#777b9b',
                }}
              >
                {errorInfo.message}
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  maxWidth: '380px',
                  margin: '0 auto',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setQaScenario('NORMAL');
                    setSearchTriggerCount((c) => c + 1);
                  }}
                  className={commonStyles.primaryCta}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Try Again</span>
                </button>
                <Link
                  href={APP_ROUTES.passenger.search}
                  className={commonStyles.outlineCta}
                >
                  Edit Search Stops
                </Link>
              </div>
            </section>
          ) : null}

          {/* Screen 5: No Rides Found */}
          {loadState === 'EMPTY' ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '24px 20px' }}
            >
              <div style={{ maxWidth: '320px', margin: '0 auto' }}>
                <Image
                  src="/images/passenger/bus-magnifying-empty.png"
                  alt="No rides matching your search illustration"
                  width={360}
                  height={230}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
              <h2 style={{ margin: '12px 0 4px', fontSize: '1.375rem', fontWeight: 800 }}>
                No rides found
              </h2>
              <p style={{ margin: 0, fontSize: '0.9375rem', color: '#777b9b' }}>
                We couldn&apos;t find any rides matching your search right now.
              </p>

              <div
                className={commonStyles.softLavenderCard}
                style={{
                  marginTop: '18px',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                  <Lightbulb size={18} color="#4035f5" aria-hidden="true" />
                  <span>Try these suggestions</span>
                </div>
                {[
                  { icon: Search, text: 'Check different stops or nearby areas' },
                  { icon: Calendar, text: 'Try a different date or time' },
                  { icon: MapPin, text: 'Increase your search radius' },
                  { icon: SlidersHorizontal, text: 'Remove some filters (e.g. price or time)' },
                ].map((tip) => {
                  const TipIcon = tip.icon;
                  return (
                    <Link
                      key={tip.text}
                      href={APP_ROUTES.passenger.search}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '8px 6px',
                        color: '#11152f',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        borderBottom: '1px solid #e2e5f8',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <TipIcon size={15} color="#4035f5" aria-hidden="true" />
                        <span>{tip.text}</span>
                      </span>
                      <span style={{ color: '#777b9b' }}>›</span>
                    </Link>
                  );
                })}
              </div>

              <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                <Link
                  href={APP_ROUTES.passenger.search}
                  className={commonStyles.primaryCta}
                >
                  <ArrowUpDown size={16} aria-hidden="true" />
                  <span>Try a Different Location</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setQaScenario('NORMAL');
                    setSearchTriggerCount((c) => c + 1);
                  }}
                  className={commonStyles.outlineCta}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Refresh Search</span>
                </button>
              </div>
            </section>
          ) : null}

          {/* Screen 6: Search Results List */}
          {loadState === 'READY' ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  overflowX: 'auto',
                  paddingBottom: '2px',
                }}
                role="tablist"
                aria-label="Filter available rides"
              >
                {(
                  [
                    ['ALL', 'All'],
                    ['PRICE', 'Price (≤₹18)'],
                    ['TIME', 'Time (≤8 min)'],
                    ['NEARBY', 'Nearby (≤2 km)'],
                  ] as const
                ).map(([chipId, label]) => {
                  const active = filterChip === chipId;
                  return (
                    <button
                      key={chipId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilterChip(chipId)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '999px',
                        border: active
                          ? '1.5px solid #4035f5'
                          : '1px solid #e2e5f3',
                        backgroundColor: active ? '#eef0ff' : '#ffffff',
                        color: active ? '#4035f5' : '#5d6480',
                        fontSize: '0.84375rem',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
                  {visibleRides.length} ride
                  {visibleRides.length === 1 ? '' : 's'} found
                </p>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.84375rem', color: '#777b9b' }}>
                  <span>Sort by</span>
                  <select
                    aria-label="Sort rides by"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as RideSortOption)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '999px',
                      border: '1px solid #e2e5f3',
                      backgroundColor: '#ffffff',
                      fontWeight: 700,
                      color: '#11152f',
                    }}
                  >
                    <option value="NEAREST">Nearest</option>
                    <option value="LOWEST_PRICE">Lowest price</option>
                    <option value="EARLIEST">Earliest departure</option>
                    <option value="HIGHEST_RATED">Highest rated</option>
                  </select>
                </label>
              </div>

              {visibleRides.length === 0 ? (
                <section className={commonStyles.card} style={{ textAlign: 'center', padding: '24px' }}>
                  <p style={{ margin: '0 0 12px', fontWeight: 700 }}>
                    No rides match the selected filter chip.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilterChip('ALL')}
                    className={commonStyles.outlineCta}
                    style={{ maxWidth: '240px', margin: '0 auto' }}
                  >
                    Reset Filters
                  </button>
                </section>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr',
                    gap: '14px',
                  }}
                >
                  {visibleRides.map((ride) => (
                    <RideCard key={ride.id} ride={ride} />
                  ))}
                </div>
              )}
            </>
          ) : null}

          {/* Explicit QA State Switcher (Empty vs Network vs Server Error) */}
          <div
            style={{
              marginTop: '6px',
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
            <span>
              <Clock size={13} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
              Preview Search States (Demo Adapter):
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(
                [
                  ['NORMAL', 'Matched Rides'],
                  ['EMPTY', 'No Rides Found'],
                  ['NETWORK_ERROR', 'Network Error'],
                  ['SERVER_ERROR', 'Server Error'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setQaScenario(mode);
                    setSearchTriggerCount((c) => c + 1);
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #d5dafc',
                    backgroundColor: qaScenario === mode ? '#4035f5' : '#f7f8ff',
                    color: qaScenario === mode ? '#ffffff' : '#3025d9',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

