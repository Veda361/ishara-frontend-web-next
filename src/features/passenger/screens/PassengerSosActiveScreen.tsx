'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Headphones,
  MapPin,
  PhoneCall,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import {
  EmergencyMap,
  SOSStatusTimeline,
} from '../components/SafetyComponents';
import { usePassenger } from '../hooks/usePassenger';
import type { SosIncidentType } from '../types';

function formatElapsedMmSs(startedAtIso: string, nowMs: number): string {
  const startMs = new Date(startedAtIso).getTime();
  const secs = Number.isNaN(startMs)
    ? 0
    : Math.max(0, Math.floor((nowMs - startMs) / 1000));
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
  const {
    bookings,
    sosSession,
    resolvedSosSummary,
    triggerSos,
    escalateSos,
    refreshSos,
  } = usePassenger();

  const [nowMs, setNowMs] = useState(Date.now());
  const [liveTrackingActive, setLiveTrackingActive] = useState(true);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [triggerBusy, setTriggerBusy] = useState(false);
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [incidentType, setIncidentType] =
    useState<SosIncidentType>('SECURITY_THREAT');
  const [description, setDescription] = useState('');
  const [showEscalateConfirm, setShowEscalateConfirm] = useState(false);

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshSos(controller.signal);
    return () => controller.abort();
  }, [guard.authorized, refreshSos]);

  useEffect(() => {
    if (!sosSession?.active) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [sosSession?.active]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="SOS Safety" />;
  }

  const eligibleBooking = bookings.find(
    (b) => b.backendStatus === 'ACCEPTED' || b.backendStatus === 'CONFIRMED',
  );

  const handleManualSosTrigger = () => {
    if (triggerBusy) return;
    setTriggerBusy(true);
    setTriggerError(null);

    const submitWithCoords = async (
      coordinates?: { latitude: number; longitude: number; accuracyMeters?: number },
      locationLabel?: string,
    ) => {
      const res = await triggerSos({
        bookingId: eligibleBooking?.id,
        journeyId: eligibleBooking?.journeyId,
        incidentType,
        coordinates,
        locationLabel:
          locationLabel ?? 'Coordinates unavailable (browser permission optional)',
        description:
          description.trim() || 'Passenger emergency SOS triggered from web safety panel',
      });
      setTriggerBusy(false);
      if (!res.ok) {
        setTriggerError(
          res.errorMessage ??
            'Could not register SOS incident with server. Call 112 / 100 immediately if in danger.',
        );
      }
    };

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      void submitWithCoords(undefined, 'Browser GPS unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void submitWithCoords(
          {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            ...(pos.coords.accuracy ? { accuracyMeters: pos.coords.accuracy } : {}),
          },
          `Device GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
        );
      },
      () => {
        void submitWithCoords(undefined, 'GPS permission unavailable — incident sent without location');
      },
      { timeout: 5000 },
    );
  };

  if (!sosSession?.active && resolvedSosSummary && !eligibleBooking) {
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
              <h1 className={commonStyles.pageTitle}>SOS Incident Summary</h1>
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
              <div
                style={{
                  width: '90px',
                  height: '90px',
                  margin: '0 auto',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(22, 167, 101, 0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={42} color="#16a765" />
              </div>

              <div>
                <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#11152f' }}>
                  Latest SOS Status: {resolvedSosSummary.status}
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#777b9b' }}>
                  {resolvedSosSummary.resolutionNotes ??
                    'Resolved by ISHAARA Trust & Safety team.'}
                </p>
              </div>

              <div
                className={commonStyles.card}
                style={{ textAlign: 'left', backgroundColor: '#fafbff' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ color: '#777b9b' }}>
                      <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Triggered at
                    </span>
                    <strong>{resolvedSosSummary.triggeredAtLabel}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ color: '#777b9b' }}>
                      <Clock size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Duration
                    </span>
                    <strong>{resolvedSosSummary.durationLabel}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ color: '#777b9b' }}>
                      <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Location
                    </span>
                    <strong>{resolvedSosSummary.locationLabel}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ color: '#777b9b' }}>
                      <Users size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Emergency Contacts Configured
                    </span>
                    <strong>{resolvedSosSummary.emergencyContactsCount}</strong>
                  </div>
                </div>
              </div>

              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
              >
                Back to My Rides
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
              <h1 className={commonStyles.pageTitle}>SOS Emergency Safety</h1>
            </div>

            <div className={commonStyles.feedbackBannerError} role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PhoneCall size={18} aria-hidden="true" />
                <span>
                  Emergency Disclosure: For immediate life-threatening emergencies, call{' '}
                  <a href="tel:112" style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    112
                  </a>{' '}
                  or{' '}
                  <a href="tel:100" style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    100
                  </a>{' '}
                  directly. Police dispatch is NOT automated from this web app.
                </span>
              </div>
            </div>

            <section className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ textAlign: 'center' }}>
                <ShieldAlert
                  size={40}
                  color="#ef3548"
                  style={{ margin: '0 auto 8px' }}
                  aria-hidden="true"
                />
                <h2 style={{ margin: '0 0 4px', fontSize: '1.25rem', fontWeight: 800 }}>
                  Trigger Safety SOS Incident
                </h2>
                <p style={{ margin: 0, fontSize: '0.875rem', color: '#777b9b' }}>
                  {eligibleBooking
                    ? `Linked to booking ${eligibleBooking.pickupName} → ${eligibleBooking.destinationName}`
                    : 'Requires an active/recent eligible ride on ISHAARA.'}
                </p>
              </div>

              {triggerError ? (
                <div className={commonStyles.feedbackBannerError} role="alert">
                  {triggerError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="sos-incident-type"
                  style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '6px' }}
                >
                  Incident Type
                </label>
                <select
                  id="sos-incident-type"
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value as SosIncidentType)}
                  style={{
                    width: '100%',
                    height: '42px',
                    borderRadius: '12px',
                    border: '1px solid #d5d9f2',
                    padding: '0 12px',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="SECURITY_THREAT">Security Threat</option>
                  <option value="ROUTE_DEVIATION">Unexpected Route Deviation</option>
                  <option value="MEDICAL">Medical Emergency</option>
                  <option value="ACCIDENT">Road Accident</option>
                  <option value="VEHICLE_BREAKDOWN">Vehicle Breakdown</option>
                  <option value="OTHER">Other Emergency</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="sos-notes"
                  style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '6px' }}
                >
                  Emergency Details (optional)
                </label>
                <textarea
                  id="sos-notes"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share helpful details if safe to type (location permission is optional)..."
                  style={{
                    width: '100%',
                    borderRadius: '12px',
                    border: '1px solid #d5d9f2',
                    padding: '10px 12px',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <button
                type="button"
                disabled={triggerBusy || !eligibleBooking}
                onClick={handleManualSosTrigger}
                className={commonStyles.primaryCta}
                style={{ backgroundColor: '#ef3548' }}
              >
                <ShieldAlert size={17} aria-hidden="true" />
                <span>
                  {triggerBusy
                    ? 'Submitting SOS Incident...'
                    : 'Trigger Backend SOS Incident'}
                </span>
              </button>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const timerText = formatElapsedMmSs(sosSession.startedAtIso, nowMs);

  const handleRecenter = () => {
    setMapNotice(
      sosSession.locationSource === 'BROWSER_GPS'
        ? `Incident GPS coordinates: ${sosSession.locationLabel}`
        : 'Incident recorded without GPS coordinates.',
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
              <h1 className={commonStyles.pageTitle}>SOS Active ({sosSession.backendStatus})</h1>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => void refreshSos()}
                className={commonStyles.backBtn}
                aria-label="Refresh SOS incident status"
              >
                <RefreshCw size={15} aria-hidden="true" />
              </button>
              <span
                className={commonStyles.pillRed}
                style={{ fontSize: '0.9rem', padding: '6px 14px' }}
                aria-label={`Emergency elapsed time ${timerText}`}
              >
                ● {timerText}
              </span>
            </div>
          </div>

          {!sosSession.externalPoliceDispatched ? (
            <div className={commonStyles.feedbackBannerError} role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} aria-hidden="true" />
                <span>
                  ISHAARA Safety Operations has logged incident{' '}
                  <strong>{sosSession.incidentId}</strong>. External police emergency
                  services are NOT automatically dispatched — call{' '}
                  <a href="tel:112" style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    112
                  </a>{' '}
                  or{' '}
                  <a href="tel:100" style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    100
                  </a>{' '}
                  directly if in immediate danger.
                </span>
              </div>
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
              setLiveTrackingActive((prev) => !prev)
            }
          />

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem', fontWeight: 800, color: '#11152f' }}>
                  Active Incident Timeline
                </h2>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#777b9b' }}>
                  Location: {sosSession.locationLabel} · Escalations: {sosSession.escalationCount}
                </p>
              </div>
              <span className={commonStyles.pillGreen}>
                <Check size={12} aria-hidden="true" />
                {sosSession.backendStatus}
              </span>
            </div>

            <SOSStatusTimeline events={sosSession.steps} />

            <div
              style={{
                marginTop: '14px',
                padding: '12px',
                borderRadius: '12px',
                backgroundColor: '#fafbff',
                border: '1px solid #e6e8f6',
                fontSize: '0.8125rem',
                color: '#5d6480',
              }}
            >
              <Headphones size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              Emergency contacts configured: <strong>{sosSession.emergencyContactsCount}</strong>{' '}
              · Safety operators resolve and close incidents once confirmed safe.
            </div>

            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                disabled={escalating}
                onClick={() => setShowEscalateConfirm(true)}
                className={commonStyles.dangerOutlineCta}
              >
                <Shield size={16} aria-hidden="true" />
                <span>
                  {escalating ? 'Escalating SOS...' : 'Escalate Priority with Safety Team'}
                </span>
              </button>
            </div>
          </section>
        </PageContainer>
      </main>

      <ConfirmationDialog
        open={showEscalateConfirm}
        title="Escalate SOS incident?"
        description="This immediately increases incident priority and alerts on-duty platform safety operators."
        confirmLabel="Yes, Escalate Now"
        cancelLabel="Cancel"
        tone="danger"
        busy={escalating}
        onCancel={() => setShowEscalateConfirm(false)}
        onConfirm={() => {
          if (!sosSession.incidentId || escalating) return;
          setEscalating(true);
          void escalateSos(
            sosSession.incidentId,
            'Escalated by passenger from active SOS screen',
          )
            .then((res) => {
              if (!res.ok && res.errorMessage) {
                setMapNotice(res.errorMessage);
              }
            })
            .finally(() => {
              setEscalating(false);
              setShowEscalateConfirm(false);
            });
        }}
      />
    </PassengerAppShell>
  );
}
