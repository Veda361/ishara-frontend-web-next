'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Clock,
  FileText,
  GraduationCap,
  MessageSquare,
  Phone,
  Route,
  Users,
  X,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { RouteMapPreview } from '@/features/trips/components/RouteMapPreview';
import { DeclineReasonModal } from '../components/DeclineReasonModal';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { useDriverOps } from '../hooks/useDriverOps';
import { canAcceptPassengerRequest } from '../utils/driverCapabilities';
import styles from './RideRequestDetailsScreen.module.css';

interface RideRequestDetailsScreenProps {
  requestId: string;
}

export function RideRequestDetailsScreen({
  requestId,
}: RideRequestDetailsScreenProps) {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData } = useDriverOnboarding();
  const {
    capabilities,
    getRequestById,
    acceptRequest,
    declineRequest,
  } = useDriverOps();

  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [contactDialog, setContactDialog] = useState<'CALL' | 'MESSAGE' | null>(
    null,
  );
  const [messageDraft, setMessageDraft] = useState(
    'Hi, I am your ISHAARA bus driver approaching the pickup stop shortly.',
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'info' | 'error';
    message: string;
    tripId?: string;
  } | null>(null);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Ride Request Details" />
    );
  }

  const request = getRequestById(requestId);

  if (!request) {
    return (
      <DriverAppShell activeTab="requests">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={styles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 className={styles.heading}>Ride Request Not Found</h1>
              <p className={styles.subtitle}>
                This request may belong to another driver mode or was cleared.
              </p>
              <div style={{ marginTop: '16px' }}>
                <PrimaryButton
                  href={APP_ROUTES.driver.requests}
                  variant="driver"
                  size="md"
                >
                  Back to Passenger Requests
                </PrimaryButton>
              </div>
            </section>
          </PageContainer>
        </main>
      </DriverAppShell>
    );
  }

  const permission = canAcceptPassengerRequest(request, driverData);

  const handleAccept = async () => {
    setSubmitting(true);
    setFeedback(null);
    const res = await acceptRequest(request.id);
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({
        kind: 'error',
        message: res.error ?? 'Could not accept ride request.',
      });
      return;
    }

    setFeedback({
      kind: 'ok',
      message: `${request.passengerName} has been added to your active route (${res.tripId}).`,
      tripId: res.tripId,
    });
  };

  const handleDeclineConfirm = async (reason: string) => {
    setSubmitting(true);
    const res = await declineRequest(request.id, reason);
    setSubmitting(false);
    setShowDeclineModal(false);

    if (!res.ok) {
      setFeedback({
        kind: 'error',
        message: res.error ?? 'Could not decline ride request.',
      });
      return;
    }

    setFeedback({
      kind: 'info',
      message: `Ride request declined (${reason}). Returned status to declined.`,
    });
  };

  return (
    <DriverAppShell activeTab="requests">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Top Header */}
          <div className={styles.topBar}>
            <Link
              href={APP_ROUTES.driver.requests}
              className={commonStyles.backCircleBtn}
              aria-label="Back to Passenger Requests"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>

            <div className={styles.topCenter}>
              <h1 className={styles.heading}>Ride Request</h1>
              <p className={styles.subtitle}>Request Details</p>
            </div>

            <div className={styles.topStatusWrap}>
              {request.status === 'ACCEPTED' ? (
                <span className={styles.statusPillAccepted}>Accepted</span>
              ) : request.status === 'DECLINED' ? (
                <span className={styles.statusPillDeclined}>Declined</span>
              ) : (
                <span className={styles.statusPillNew}>New Request</span>
              )}
              <span className={styles.timeAgo}>{request.requestedAgo}</span>
            </div>
          </div>

          {!capabilities.isAuthorizedToOperate ? (
            <section className={commonStyles.restrictionBanner} role="alert">
              <p className={commonStyles.restrictionText}>
                {capabilities.restrictionReason}
              </p>
            </section>
          ) : null}

          {feedback ? (
            <div
              className={
                feedback.kind === 'ok'
                  ? commonStyles.statusFeedbackOk
                  : feedback.kind === 'info'
                    ? commonStyles.statusFeedbackInfo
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

          {/* Passenger Info Card */}
          <section className={`${styles.card} ${styles.passengerCard}`}>
            <div className={styles.passengerInfo}>
              <Image
                src={request.passengerAvatar}
                alt={request.passengerName}
                width={56}
                height={56}
                className={styles.avatar}
              />
              <div>
                <h2 className={styles.passengerName}>
                  {request.passengerName}
                </h2>
                <span className={styles.categoryChip}>
                  <GraduationCap size={13} aria-hidden="true" />
                  <span>{request.passengerRoleLabel}</span>
                </span>
                <p className={styles.schoolLine}>
                  {request.classOrDesignation} • {request.institutionName}
                </p>
              </div>
            </div>

            <div className={styles.contactActions}>
              <button
                type="button"
                className={styles.circleIconBtn}
                onClick={() => setContactDialog('CALL')}
                aria-label={`Call ${request.passengerName}`}
              >
                <Phone size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.circleIconBtn}
                onClick={() => setContactDialog('MESSAGE')}
                aria-label={`Message ${request.passengerName}`}
              >
                <MessageSquare size={18} aria-hidden="true" />
              </button>
            </div>
          </section>

          {contactDialog === 'CALL' ? (
            <section className={commonStyles.statusFeedbackInfo} role="region" aria-label="Call demonstration confirmation">
              <span>
                Demo Call Confirmation: Call {request.passengerName} at{' '}
                <strong>{request.contactPhone}</strong> (Mock contact data).
              </span>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <a
                  href={`tel:${request.contactPhone.replace(/\s+/g, '')}`}
                  style={{ fontWeight: 800, color: '#0b46f6' }}
                >
                  Open Device Dialer
                </a>
                <button
                  type="button"
                  onClick={() => setContactDialog(null)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: 'var(--color-ink-muted)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </section>
          ) : null}

          {contactDialog === 'MESSAGE' ? (
            <section className={styles.card} aria-label="Frontend message demonstration">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '0.875rem' }}>
                  Quick Message to {request.passengerName} (Demo Preview — Not Sent)
                </strong>
                <button
                  type="button"
                  onClick={() => setContactDialog(null)}
                  style={{ border: 0, background: 'transparent', cursor: 'pointer' }}
                  aria-label="Close quick message panel"
                >
                  <X size={16} />
                </button>
              </div>
              <textarea
                className={commonStyles.textarea}
                value={messageDraft}
                onChange={(e) => setMessageDraft(e.target.value)}
              />
              <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'flex-end' }}>
                <PrimaryButton
                  type="button"
                  variant="driver"
                  size="md"
                  onClick={() => {
                    setContactDialog(null);
                    setFeedback({
                      kind: 'info',
                      message: `Demo message preview prepared for ${request.passengerName}: "${messageDraft}". (Live SMS/chat requires backend integration.)`,
                    });
                  }}
                >
                  Simulate Send Message
                </PrimaryButton>
              </div>
            </section>
          ) : null}

          <div className={styles.desktopSplit}>
            {/* Route Map Card */}
            <section className={styles.card}>
              <div className={styles.mapWrap}>
                <span className={styles.mapMetricBadge}>
                  {request.distanceKm} km • ~{request.estimatedDurationMin} min
                </span>
                <RouteMapPreview
                  pickupLabel={request.pickupName}
                  dropLabel={request.dropName}
                  vehicleProgress="MIDWAY"
                />
              </div>
            </section>

            {/* Stops & Metrics + Student Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <section className={styles.card}>
                <div className={styles.stopsStack}>
                  <span className={styles.stopsLine} aria-hidden="true" />
                  <div className={styles.stopRow}>
                    <div>
                      <span className={styles.dotPickup} aria-hidden="true" />
                      <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 800, color: '#0d9b54' }}>
                        Pickup Location
                      </p>
                      <p style={{ margin: '2px 0 0', fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                        {request.pickupName}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                        {request.pickupAddress} · Landmark: {request.pickupLandmark}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                        {request.estimatedPickupTime}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                        Est. pickup
                      </p>
                    </div>
                  </div>

                  <div className={styles.stopRow}>
                    <div>
                      <span className={styles.dotDrop} aria-hidden="true" />
                      <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 800, color: '#0b66f5' }}>
                        Drop Location
                      </p>
                      <p style={{ margin: '2px 0 0', fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                        {request.dropName}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                        {request.dropAddress}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                        {request.estimatedDropTime}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                        Est. drop
                      </p>
                    </div>
                  </div>
                </div>

                <div className={styles.metricsRow}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Route size={16} color="#64748b" aria-hidden="true" />
                    <div>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                        Distance
                      </p>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                        {request.distanceKm} km
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={16} color="#64748b" aria-hidden="true" />
                    <div>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                        Est. Time
                      </p>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                        {request.estimatedDurationMin} min
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={16} color="#64748b" aria-hidden="true" />
                    <div>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                        Passengers
                      </p>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                        {request.passengerCountLabel}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Student Details */}
              <section className={styles.card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <GraduationCap size={18} color="#0b66f5" aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Student Details
                  </h2>
                </div>
                <div className={styles.studentGrid}>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      Name
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.875rem', fontWeight: 700 }}>
                      {request.passengerName}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      School
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.875rem', fontWeight: 700 }}>
                      {request.institutionName}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      Class / Designation
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.875rem', fontWeight: 700 }}>
                      {request.classOrDesignation}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      Contact
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.875rem', fontWeight: 700 }}>
                      {request.contactPhone}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Additional Notes */}
          <section className={styles.notesCard}>
            <FileText size={18} color="#0b66f5" style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <div>
              <h2 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>
                Additional Notes
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: '0.84375rem', color: 'var(--color-ink-secondary)' }}>
                {request.additionalNotes}
              </p>
            </div>
          </section>

          {/* Bottom Accept / Decline */}
          {request.status === 'ACCEPTED' ? (
            <div className={commonStyles.statusFeedbackOk}>
              <span>
                Request accepted and scheduled on your route.
              </span>
              {request.linkedTripId ? (
                <PrimaryButton
                  href={APP_ROUTES.driver.tripReady(request.linkedTripId)}
                  variant="driver"
                  size="md"
                >
                  Open Trip Ready
                </PrimaryButton>
              ) : null}
            </div>
          ) : (
            <div className={styles.bottomActions}>
              <button
                type="button"
                className={`${styles.actionBtnLarge} ${styles.declineLarge}`}
                disabled={submitting || request.status === 'DECLINED'}
                onClick={() => setShowDeclineModal(true)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.95rem' }}>
                  <X size={17} aria-hidden="true" />
                  Decline
                </span>
                <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                  Not able to take this trip
                </span>
              </button>

              <button
                type="button"
                className={`${styles.actionBtnLarge} ${styles.acceptLarge}`}
                disabled={submitting || !permission.allowed}
                title={permission.reason}
                onClick={() => void handleAccept()}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.95rem' }}>
                  <Check size={17} aria-hidden="true" />
                  {submitting ? 'Accepting...' : 'Accept'}
                </span>
                <span style={{ fontSize: '0.75rem', opacity: 0.92 }}>
                  Add to your route
                </span>
              </button>
            </div>
          )}
        </PageContainer>
      </main>

      {showDeclineModal ? (
        <DeclineReasonModal
          passengerName={request.passengerName}
          submitting={submitting}
          onCancel={() => setShowDeclineModal(false)}
          onConfirm={(reason) => void handleDeclineConfirm(reason)}
        />
      ) : null}
    </DriverAppShell>
  );
}
