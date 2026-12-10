'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bus,
  Calendar,
  Check,
  Clock,
  Headphones,
  MapPin,
  PhoneOff,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import {
  EmergencyMap,
  SOSStatusTimeline,
} from '../components/SafetyComponents';
import { usePassenger } from '../hooks/usePassenger';

function formatElapsedMmSs(startedAtMs: number, nowMs: number): string {
  const secs = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function PassengerSosActiveScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { state } = useAuthSession();
  const { sosSession, resolvedSosSummary, triggerSos, endSos } = usePassenger();

  const [nowMs, setNowMs] = useState(Date.now());
  const [liveTrackingActive, setLiveTrackingActive] = useState(true);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  useEffect(() => {
    if (!sosSession?.active) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [sosSession?.active]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="SOS Active" />;
  }

  // Final SOS Resolved Screen (matching attached reference screenshot)
  if (!sosSession?.active && resolvedSosSummary) {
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
              <h1 className={commonStyles.pageTitle}>SOS Resolved</h1>
              <span style={{ width: '40px' }} aria-hidden="true" />
            </div>

            <section
              className={commonStyles.card}
              style={{
                textAlign: 'center',
                padding: '28px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {/* Emerald Shield Halo Badge */}
              <div
                style={{
                  width: '108px',
                  height: '108px',
                  margin: '0 auto',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(22, 167, 101, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-hidden="true"
              >
                <span
                  style={{
                    width: '74px',
                    height: '74px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(22, 167, 101, 0.2)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ShieldCheck size={42} color="#16a765" fill="#16a765" />
                </span>
              </div>

              <div>
                <h2 style={{ margin: 0, fontSize: '1.625rem', fontWeight: 800, color: '#11152f' }}>
                  SOS Resolved
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.95rem', color: '#777b9b' }}>
                  We&apos;re glad you&apos;re safe.
                </p>
              </div>

              {/* Green Notification Success Panel */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '14px',
                  backgroundColor: '#e7f8ef',
                  border: '1px solid #b5ebd0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '999px',
                    backgroundColor: '#16a765',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <Check size={17} strokeWidth={3} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem', color: '#0d7a43' }}>
                    Your SOS has been resolved successfully.
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: '#166534' }}>
                    Your live location is no longer being shared.
                  </span>
                </div>
              </div>

              {/* Incident Summary Card */}
              <div
                className={commonStyles.card}
                style={{ textAlign: 'left', backgroundColor: '#fafbff' }}
              >
                <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
                  Incident Summary
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={15} aria-hidden="true" />
                      Triggered at
                    </span>
                    <strong style={{ color: '#11152f' }}>
                      {resolvedSosSummary.triggeredAtLabel}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Clock size={15} aria-hidden="true" />
                      Duration
                    </span>
                    <strong style={{ color: '#11152f' }}>
                      {resolvedSosSummary.durationLabel}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={15} aria-hidden="true" />
                      Location
                    </span>
                    <strong style={{ color: '#11152f', textAlign: 'right' }}>
                      {resolvedSosSummary.locationLabel}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Shield size={15} aria-hidden="true" />
                      Status
                    </span>
                    <span className={commonStyles.pillGreen}>Resolved</span>
                  </div>
                </div>
              </div>

              {/* People Notified Card */}
              <div
                className={commonStyles.card}
                style={{ textAlign: 'left', backgroundColor: '#fafbff' }}
              >
                <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
                  People Notified
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={15} aria-hidden="true" />
                      Emergency Contacts
                    </span>
                    <strong style={{ color: '#11152f' }}>
                      {resolvedSosSummary.contactsNotifiedCount} contacts
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Bus size={15} aria-hidden="true" />
                      Driver/Conductor
                    </span>
                    <strong style={{ color: '#11152f' }}>
                      {resolvedSosSummary.driverName}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#777b9b', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Headphones size={15} aria-hidden="true" />
                      Support Team
                    </span>
                    <strong style={{ color: '#11152f' }}>
                      {resolvedSosSummary.supportTeamLabel}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Thank You Card */}
              <div
                className={commonStyles.softLavenderCard}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}
              >
                <span
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '999px',
                    backgroundColor: '#e7f8ef',
                    color: '#16a765',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem', color: '#11152f' }}>
                    Thank you for staying safe!
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: '#5d6480' }}>
                    We&apos;re always here for you, wherever you travel.
                  </span>
                </div>
              </div>

              <Link
                href={APP_ROUTES.passenger.dashboard}
                className={commonStyles.primaryCta}
              >
                Back to Home
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  if (!sosSession || !sosSession.active) {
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
              <h1 className={commonStyles.pageTitle}>SOS Safety Tracking</h1>
            </div>

            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '32px 20px' }}
            >
              <ShieldAlert
                size={42}
                color="#ef3548"
                style={{ margin: '0 auto 10px' }}
                aria-hidden="true"
              />
              <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 800 }}>
                No Active SOS Emergency
              </h2>
              <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: '#777b9b' }}>
                Trigger SOS from the Travel Safety sheet on My Rides or activate
                the prototype workflow below if you need emergency assistance.
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  maxWidth: '420px',
                  margin: '0 auto',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    void triggerSos({
                      emergencyContactsCount: state.profile?.emergencyContact
                        ? 1
                        : 3,
                      locationLabel: 'Near SRGI Campus, Jhansi',
                      locationSource: 'UNAVAILABLE_DEMO',
                    })
                  }
                  className={commonStyles.dangerOutlineCta}
                >
                  Activate Demo SOS Workflow
                </button>
                <Link
                  href={APP_ROUTES.passenger.myRides}
                  className={commonStyles.outlineCta}
                >
                  Back to My Rides
                </Link>
              </div>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const timerText = formatElapsedMmSs(sosSession.startedAtMs, nowMs);

  const handleRecenter = () => {
    setMapNotice(
      sosSession.locationSource === 'BROWSER_GPS'
        ? `Recentered on browser GPS position: ${sosSession.locationLabel}.`
        : 'Live GPS unavailable in current browser permission — recentered on demo route corridor.',
    );
  };

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.myRides)}
                className={commonStyles.backBtn}
                aria-label="Back to My Rides"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <h1 className={commonStyles.pageTitle}>SOS Active</h1>
            </div>

            <span
              className={commonStyles.pillRed}
              style={{ fontSize: '0.9rem', padding: '6px 14px' }}
              aria-label={`Emergency elapsed time ${timerText}`}
            >
              ● {timerText}
            </span>
          </div>

          {sosSession.locationSource === 'UNAVAILABLE_DEMO' ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              Frontend Safety Prototype: Real GPS/dispatch SMS APIs are not yet
              connected. In a real emergency, please call <strong>112</strong>{' '}
              or <strong>100</strong> directly from your phone.
            </div>
          ) : null}

          {mapNotice ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {mapNotice}
            </div>
          ) : null}

          <EmergencyMap
            session={sosSession}
            liveTrackingActive={liveTrackingActive}
            onRecenter={handleRecenter}
            onToggleLiveTracking={() =>
              setLiveTrackingActive((prev) => {
                const next = !prev;
                setMapNotice(
                  next
                    ? 'Live Tracking preview enabled.'
                    : 'Live Tracking preview paused.',
                );
                return next;
              })
            }
          />

          <section className={commonStyles.card}>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontWeight: 800, color: '#11152f' }}>
              Your SOS has been triggered
            </h2>
            <p style={{ margin: '0 0 18px', fontSize: '0.875rem', color: '#777b9b' }}>
              Location context: {sosSession.locationLabel}
            </p>

            <SOSStatusTimeline events={sosSession.events} />

            <div style={{ marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setShowEndConfirm(true)}
                className={commonStyles.dangerOutlineCta}
                style={{
                  minHeight: '56px',
                  flexDirection: 'column',
                  gap: '2px',
                  padding: '10px 16px',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '1rem', fontWeight: 800 }}>
                  <PhoneOff size={17} aria-hidden="true" />
                  End SOS
                </span>
                <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                  Only if you are safe
                </span>
              </button>
            </div>
          </section>
        </PageContainer>
      </main>

      <ConfirmationDialog
        open={showEndConfirm}
        title="End active SOS?"
        description="Confirm only if you are safe. Ending SOS closes this emergency workflow and stops location sharing preview."
        confirmLabel="Yes, I Am Safe — End SOS"
        cancelLabel="Keep SOS Active"
        tone="danger"
        onCancel={() => setShowEndConfirm(false)}
        onConfirm={() => {
          endSos();
          setShowEndConfirm(false);
        }}
      />
    </PassengerAppShell>
  );
}
