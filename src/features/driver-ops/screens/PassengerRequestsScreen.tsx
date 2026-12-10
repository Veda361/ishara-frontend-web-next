'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  Route,
  Users,
  X,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import {
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { DeclineReasonModal } from '../components/DeclineReasonModal';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { MiniRoutePreview } from '../components/MiniRoutePreview';
import { useDriverOps } from '../hooks/useDriverOps';
import type { PassengerRequest, RequestFilterTab } from '../types';
import { canAcceptPassengerRequest } from '../utils/driverCapabilities';
import styles from './PassengerRequestsScreen.module.css';

export function PassengerRequestsScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData } = useDriverOnboarding();
  const {
    capabilities,
    requests,
    acceptRequest,
    declineRequest,
  } = useDriverOps();

  const [filter, setFilter] = useState<RequestFilterTab>('ALL');
  const [declineTarget, setDeclineTarget] = useState<PassengerRequest | null>(
    null,
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'error';
    message: string;
    tripId?: string;
  } | null>(null);

  // Active requests exclude declined items from main pending stream
  const activeRequests = useMemo(
    () => requests.filter((req) => req.status !== 'DECLINED'),
    [requests],
  );

  const counts = useMemo(() => {
    const pending = activeRequests.filter((r) => r.status !== 'ACCEPTED');
    return {
      ALL: pending.length,
      NEARBY: pending.filter((r) => r.categories.includes('NEARBY')).length,
      ON_ROUTE: pending.filter((r) => r.categories.includes('ON_ROUTE')).length,
      UPCOMING: pending.filter((r) => r.categories.includes('UPCOMING')).length,
    };
  }, [activeRequests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'ALL') return activeRequests;
    return activeRequests.filter((req) => req.categories.includes(filter));
  }, [activeRequests, filter]);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Passenger Requests" />
    );
  }

  const handleAccept = async (req: PassengerRequest) => {
    setBusyId(req.id);
    setFeedback(null);
    const res = await acceptRequest(req.id);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        kind: 'error',
        message: res.error ?? 'Unable to accept passenger request.',
      });
      return;
    }

    setFeedback({
      kind: 'ok',
      message: `Accepted ${req.passengerName} and added to your active route (${res.tripId}).`,
      tripId: res.tripId,
    });
  };

  const handleConfirmDecline = async (reason: string) => {
    if (!declineTarget) return;
    setBusyId(declineTarget.id);
    const res = await declineRequest(declineTarget.id, reason);
    setBusyId(null);
    const declinedName = declineTarget.passengerName;
    setDeclineTarget(null);

    if (!res.ok) {
      setFeedback({
        kind: 'error',
        message: res.error ?? 'Could not decline request.',
      });
      return;
    }

    setFeedback({
      kind: 'ok',
      message: `Declined ${declinedName}'s request and updated your pending queue.`,
    });
  };

  const filterTabs: readonly {
    id: RequestFilterTab;
    label: string;
    count: number;
    icon?: typeof MapPin;
    urgent?: boolean;
  }[] = [
    { id: 'ALL', label: 'All Requests', count: counts.ALL, urgent: true },
    { id: 'NEARBY', label: 'Nearby', count: counts.NEARBY, icon: MapPin },
    { id: 'ON_ROUTE', label: 'On Route', count: counts.ON_ROUTE, icon: Route },
    { id: 'UPCOMING', label: 'Upcoming', count: counts.UPCOMING, icon: Clock },
  ];

  return (
    <DriverAppShell activeTab="requests">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header Banner */}
          <section className={styles.heroCard}>
            <div className={styles.heroTopRow}>
              <div className={styles.heroText}>
                <h1 className={styles.title}>Passenger Requests</h1>
                <p className={styles.subtitle}>
                  {capabilities.driverType === 'AGENCY'
                    ? 'Ride requests matching your assigned agency shuttle & campus route (Demo feed).'
                    : 'New ride requests from students near your route (Demo feed).'}
                </p>
              </div>
              <div className={styles.heroArtwork}>
                <Image
                  src="/images/driver/voice-driver-bus.png"
                  alt="ISHAARA driver and campus bus illustration"
                  fill
                  sizes="220px"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            </div>
          </section>

          {/* Driver Authorization / Pending Guard */}
          {!capabilities.isAuthorizedToOperate ? (
            <section className={commonStyles.restrictionBanner} role="alert">
              <h2 className={commonStyles.restrictionTitle}>
                Request Acceptance Restricted
              </h2>
              <p className={commonStyles.restrictionText}>
                {capabilities.restrictionReason}
              </p>
              <div>
                <PrimaryButton
                  href={getDriverResumeDestination(driverData)}
                  variant="driver"
                  size="md"
                >
                  Check Verification &amp; Membership Status
                </PrimaryButton>
              </div>
            </section>
          ) : null}

          {feedback ? (
            <div
              className={
                feedback.kind === 'ok'
                  ? commonStyles.statusFeedbackOk
                  : commonStyles.restrictionBanner
              }
              role="status"
            >
              <span>{feedback.message}</span>
              {feedback.tripId ? (
                <Link
                  href={APP_ROUTES.driver.tripReady(feedback.tripId)}
                  style={{ fontWeight: 800, color: '#0b46f6' }}
                >
                  Open Trip Ready →
                </Link>
              ) : null}
            </div>
          ) : null}

          {/* Horizontally Scrollable Filters */}
          <div
            className={styles.filterRow}
            role="tablist"
            aria-label="Filter passenger requests"
          >
            {filterTabs.map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
                >
                  {Icon ? <Icon size={15} aria-hidden="true" /> : null}
                  <span>{tab.label}</span>
                  <span
                    className={`${styles.filterBadge} ${tab.urgent && tab.count > 0 ? styles.filterBadgeRed : ''}`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Requests Feed */}
          {filteredRequests.length === 0 ? (
            <section className={styles.emptyCard}>
              <Users size={28} color="#64748b" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                No passenger requests in this filter
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: 'var(--color-ink-muted)',
                  maxWidth: '380px',
                }}
              >
                Switch back to All Requests or create a scheduled voice trip so
                nearby campus students can discover your bus.
              </p>
              <PrimaryButton
                href={APP_ROUTES.driver.tripsCreate}
                variant="driver"
                size="md"
              >
                Create Voice Trip
              </PrimaryButton>
            </section>
          ) : (
            <div className={styles.requestGrid}>
              {filteredRequests.map((req) => {
                const acceptPermission = canAcceptPassengerRequest(
                  req,
                  driverData,
                );
                const isAccepted = req.status === 'ACCEPTED';
                const isBusy = busyId === req.id;

                return (
                  <article key={req.id} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <div className={styles.passengerRow}>
                        <Image
                          src={req.passengerAvatar}
                          alt={req.passengerName}
                          width={48}
                          height={48}
                          className={styles.avatar}
                        />
                        <div>
                          <h2 className={styles.passengerName}>
                            {req.passengerName}
                          </h2>
                          <span className={styles.categoryChip}>
                            <GraduationCap size={13} aria-hidden="true" />
                            <span>{req.passengerRoleLabel}</span>
                          </span>
                        </div>
                      </div>

                      <div className={styles.statusMeta}>
                        {isAccepted ? (
                          <span className={styles.statusAccepted}>
                            Accepted
                          </span>
                        ) : req.eligibleDriverType === 'AGENCY' ? (
                          <span className={styles.statusAgency}>
                            Agency Route
                          </span>
                        ) : req.status === 'NEW_REQUEST' ? (
                          <span className={styles.statusNew}>New Request</span>
                        ) : null}
                        <span className={styles.timeAgo}>
                          {req.requestedAgo}
                        </span>
                      </div>
                    </div>

                    <div className={styles.routeBox}>
                      <div className={styles.stopsStack}>
                        <span className={styles.stopsLine} aria-hidden="true" />
                        <div className={styles.stopItem}>
                          <span className={styles.dotPickup} aria-hidden="true" />
                          <p className={styles.stopLabelGreen}>Pickup</p>
                          <p className={styles.stopTitle}>{req.pickupName}</p>
                          <p className={styles.stopAddr}>{req.pickupAddress}</p>
                        </div>
                        <div className={styles.stopItem}>
                          <span className={styles.dotDrop} aria-hidden="true" />
                          <p className={styles.stopLabelBlue}>Drop</p>
                          <p className={styles.stopTitle}>{req.dropName}</p>
                          <p className={styles.stopAddr}>{req.dropAddress}</p>
                        </div>
                      </div>

                      <Link
                        href={APP_ROUTES.driver.requestDetails(req.id)}
                        aria-label={`Inspect route map details for ${req.passengerName}`}
                      >
                        <MiniRoutePreview
                          distanceKm={req.distanceKm}
                          pickupLabel={req.pickupName}
                          dropLabel={req.dropName}
                        />
                      </Link>
                    </div>

                    <div className={styles.metricsBar}>
                      <div className={styles.metricCell}>
                        <Clock size={16} color="#64748b" aria-hidden="true" />
                        <div>
                          <p className={styles.metricLabel}>Pickup in</p>
                          <p className={styles.metricValue}>
                            {req.pickupInMinutes}
                          </p>
                        </div>
                      </div>
                      <div className={styles.metricCell}>
                        <Route size={16} color="#64748b" aria-hidden="true" />
                        <div>
                          <p className={styles.metricLabel}>Distance</p>
                          <p className={styles.metricValue}>
                            {req.distanceKm} km
                          </p>
                        </div>
                      </div>
                      <div className={styles.metricCell}>
                        <Users size={16} color="#64748b" aria-hidden="true" />
                        <div>
                          <p className={styles.metricLabel}>Passengers</p>
                          <p className={styles.metricValue}>
                            {req.passengerCountLabel}
                          </p>
                        </div>
                      </div>
                    </div>

                    {isAccepted ? (
                      <div className={commonStyles.statusFeedbackOk}>
                        <span>Added to active route</span>
                        {req.linkedTripId ? (
                          <Link
                            href={APP_ROUTES.driver.tripReady(req.linkedTripId)}
                            style={{ fontWeight: 800, color: '#0b46f6' }}
                          >
                            Launch Trip Ready →
                          </Link>
                        ) : null}
                      </div>
                    ) : (
                      <div className={styles.actionsRow}>
                        <button
                          type="button"
                          className={commonStyles.dangerOutlineBtn}
                          disabled={isBusy}
                          onClick={() => setDeclineTarget(req)}
                        >
                          <X size={16} aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          className={styles.acceptBtn}
                          disabled={isBusy || !acceptPermission.allowed}
                          title={acceptPermission.reason}
                          onClick={() => void handleAccept(req)}
                        >
                          <Check size={16} aria-hidden="true" />
                          <span>{isBusy ? 'Adding...' : 'Accept'}</span>
                        </button>
                      </div>
                    )}

                    <Link
                      href={APP_ROUTES.driver.requestDetails(req.id)}
                      className={styles.detailLinkRow}
                    >
                      <span>View full ride &amp; student details</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </PageContainer>
      </main>

      {declineTarget ? (
        <DeclineReasonModal
          passengerName={declineTarget.passengerName}
          submitting={busyId === declineTarget.id}
          onCancel={() => setDeclineTarget(null)}
          onConfirm={(reason) => void handleConfirmDecline(reason)}
        />
      ) : null}
    </DriverAppShell>
  );
}

