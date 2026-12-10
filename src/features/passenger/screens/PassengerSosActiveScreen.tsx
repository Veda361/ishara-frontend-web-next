'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  PhoneOff,
  ShieldAlert,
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
  const { sosSession, triggerSos, endSos } = usePassenger();

  const [nowMs, setNowMs] = useState(Date.now());
  const [liveTrackingActive, setLiveTrackingActive] = useState(true);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [endedNotice, setEndedNotice] = useState(false);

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

  if (endedNotice) {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '32px 20px' }}
            >
              <CheckCircle2
                size={46}
                color="#16a765"
                style={{ margin: '0 auto 10px' }}
                aria-hidden="true"
              />
              <h1 style={{ margin: '0 0 6px', fontSize: '1.4rem', fontWeight: 800 }}>
                SOS Session Ended
              </h1>
              <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: '#777b9b' }}>
                Location sharing has been stopped and your emergency tracking
                session is closed.
              </p>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '260px', margin: '0 auto' }}
              >
                Return to My Rides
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
                      locationLabel:
                        'SRGI Campus Corridor (Frontend Demo Preview)',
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
          {/* Top Bar */}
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

          {/* Map */}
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

          {/* Bottom Timeline & End SOS Panel */}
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
          setEndedNotice(true);
        }}
      />
    </PassengerAppShell>
  );
}

