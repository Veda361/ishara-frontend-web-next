'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronRight,
  Edit2,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  Share2,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { webApiClient } from '@/lib/api-client';
import { requestFreshBrowserPosition } from '@/lib/location/browserGeolocation';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { LiveLocationPreviewMap } from '../components/LiveLocationPreviewMap';
import { useDriverOps } from '../hooks/useDriverOps';
import type { TrustedContact } from '../types';
import {
  buildDriverSosTriggerPayload,
  buildSosLocationStateFromFix,
  createUnavailableSosLocationState,
  type DriverSosLocationState,
} from '../utils/sosLocation';
import styles from './DriverSosScreen.module.css';

const HOLD_DURATION_MS = 3000;

interface CallConfirmTarget {
  label: string;
  dialNumber: string;
  description: string;
}

export function DriverSosScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const {
    trustedContacts,
    sosLogs,
    addTrustedContact,
    updateTrustedContact,
    deleteTrustedContact,
    logDemoSos,
  } = useDriverOps();

  // 3-second hold timer state
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 1
  const holdStartRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const [demoConfirmation, setDemoConfirmation] = useState<{
    id: string;
    locationLabel: string;
    note: string;
    backendIncidentId?: string;
    externalPoliceDispatched?: boolean;
  } | null>(null);
  const [locationState, setLocationState] = useState<DriverSosLocationState>(() =>
    createUnavailableSosLocationState('IDLE'),
  );
  const [locatingGps, setLocatingGps] = useState(false);

  const [callConfirm, setCallConfirm] = useState<CallConfirmTarget | null>(null);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Trusted contact add/edit modal state
  const [contactModalMode, setContactModalMode] = useState<
    'CLOSED' | 'ADD' | 'EDIT'
  >('CLOSED');
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cRel, setCRel] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cError, setCError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Driver SOS Emergency" />
    );
  }

  const cancelHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartRef.current = null;
    setHolding(false);
    setHoldProgress(0);
  };

  const completeSosHold = () => {
    cancelHold();
    const localRecord = logDemoSos(locationState.label, locationState.source);
    const payload = buildDriverSosTriggerPayload(locationState, 'OTHER');
    const attachCoordinates = Boolean(payload.coordinates);

    setDemoConfirmation({
      id: localRecord.id,
      locationLabel: locationState.label,
      note: attachCoordinates
        ? 'Submitting SOS incident with attached device coordinates...'
        : 'Submitting SOS incident without GPS coordinates (precise location could not be attached)...',
    });

    void webApiClient.sos
      .trigger(payload)
      .then((incident) => {
        setDemoConfirmation({
          id: incident.id,
          backendIncidentId: incident.id,
          externalPoliceDispatched: false,
          locationLabel: locationState.label,
          note: attachCoordinates
            ? 'SOS incident recorded on ISHAARA dispatch with device coordinates. Automated external police dispatch is NOT performed — dial 112 or 100 in emergencies.'
            : 'SOS incident recorded on ISHAARA dispatch without precise GPS coordinates. Automated external police dispatch is NOT performed — dial 112 or 100 in emergencies.',
        });
      })
      .catch(() => {
        setDemoConfirmation({
          id: localRecord.id,
          externalPoliceDispatched: false,
          locationLabel: locationState.label,
          note: attachCoordinates
            ? 'SOS logged locally (backend dispatch unreachable). Please dial 112 or 100 directly for immediate help.'
            : 'SOS logged locally without precise GPS coordinates (backend dispatch unreachable). Please dial 112 or 100 directly for immediate help.',
        });
      });
  };

  const startHold = () => {
    if (holding) return;
    setHolding(true);
    holdStartRef.current = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      if (holdStartRef.current === null) return;
      const elapsed = Date.now() - holdStartRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(ratio);
      if (ratio >= 1) {
        completeSosHold();
      }
    }, 50);
  };

  const handleRequestBrowserLocation = async () => {
    setLocatingGps(true);
    try {
      const fresh = await requestFreshBrowserPosition({ maximumAgeMs: 0 });
      if (!fresh.ok) {
        setLocationState(
          createUnavailableSosLocationState(fresh.status, fresh.message),
        );
        return;
      }

      let reverseGeocodedAddress: string | null = null;
      try {
        const rev = await webApiClient.maps.reverseGeocode(fresh.position.coordinates);
        reverseGeocodedAddress = rev.formattedAddress || null;
      } catch {
        // Keep validated numeric coordinates cleanly if reverse geocode fails.
      }

      setLocationState(buildSosLocationStateFromFix(fresh.position, reverseGeocodedAddress));
    } finally {
      setLocatingGps(false);
    }
  };

  const openAddContact = () => {
    setEditingContactId(null);
    setCName('');
    setCRel('');
    setCPhone('');
    setCError(null);
    setContactModalMode('ADD');
  };

  const openEditContact = (contact: TrustedContact) => {
    setEditingContactId(contact.id);
    setCName(contact.name);
    setCRel(contact.relationship);
    setCPhone(contact.phone);
    setCError(null);
    setContactModalMode('EDIT');
  };

  const handleSaveContact = (event: React.FormEvent) => {
    event.preventDefault();
    const res =
      contactModalMode === 'EDIT' && editingContactId
        ? updateTrustedContact(editingContactId, cName, cRel, cPhone)
        : addTrustedContact(cName, cRel, cPhone);

    if (!res.ok) {
      setCError(res.error ?? 'Could not save trusted contact.');
      return;
    }
    setContactModalMode('CLOSED');
  };

  const circumference = 2 * Math.PI * 86;
  const strokeOffset = circumference * (1 - holdProgress);
  const secondsLeft = Math.max(
    0,
    ((HOLD_DURATION_MS * (1 - holdProgress)) / 1000).toFixed(1) as unknown as number,
  );

  return (
    <DriverAppShell activeTab="sos">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Dark Emergency Hero */}
          <section className={styles.sosHero}>
            <div className={styles.sosHeroBg} aria-hidden="true">
              <Image
                src="/images/driver/sos-siren-hero.png"
                alt=""
                fill
                sizes="400px"
                style={{ objectFit: 'cover' }}
              />
            </div>

            <div className={styles.sosHeroContent}>
              <Link
                href={APP_ROUTES.driver.profile}
                className={styles.backLightBtn}
                aria-label="Back to Driver Profile"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              <h1 className={styles.heroTitle}>Driver SOS</h1>
              <p className={styles.heroSub}>Get emergency help instantly</p>
              <p className={styles.heroDesc}>
                Press and hold SOS for 3 seconds if you need emergency practice
                alert preview. Prototype UI only — does not dispatch real alerts.
              </p>
            </div>
          </section>

          {/* 3-Second Press-and-Hold SOS Button */}
          <section className={styles.sosButtonSection} aria-label="Emergency SOS trigger">
            <div className={styles.sosHoldContainer}>
              <svg
                className={styles.sosRingSvg}
                width="196"
                height="196"
                viewBox="0 0 196 196"
                aria-hidden="true"
              >
                <circle
                  cx="98"
                  cy="98"
                  r="86"
                  fill="rgba(239, 68, 68, 0.1)"
                  stroke="rgba(239, 68, 68, 0.25)"
                  strokeWidth="8"
                />
                <circle
                  cx="98"
                  cy="98"
                  r="86"
                  fill="transparent"
                  stroke="#dc2626"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  transform="rotate(-90 98 98)"
                />
              </svg>

              <button
                type="button"
                onMouseDown={startHold}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onTouchStart={(e) => {
                  e.preventDefault();
                  startHold();
                }}
                onTouchEnd={cancelHold}
                onTouchCancel={cancelHold}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    cancelHold();
                  }
                }}
                className={`${styles.sosButton} ${holding ? styles.sosButtonHolding : ''}`}
                aria-label="Press and hold for 3 seconds to trigger SOS demonstration"
              >
                <PhoneCall size={34} aria-hidden="true" />
                <span className={styles.sosText}>SOS</span>
              </button>
            </div>

            <p style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: holding ? '#dc2626' : 'var(--color-ink-secondary)' }}>
              {holding
                ? `Keep holding... ${secondsLeft}s remaining (release to cancel)`
                : 'Press and hold for 3 seconds'}
            </p>

            {holding ? (
              <SecondaryButton type="button" onClick={cancelHold}>
                Cancel SOS Hold
              </SecondaryButton>
            ) : null}
          </section>

          {/* SOS Incident Confirmation */}
          {demoConfirmation ? (
            <section
              className={commonStyles.restrictionBanner}
              style={{ backgroundColor: '#fef2f2', borderColor: '#fca5a5' }}
              role="status"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#991b1b' }}>
                    {demoConfirmation.backendIncidentId
                      ? `SOS Incident Submitted (${demoConfirmation.backendIncidentId})`
                      : 'SOS Triggered'}
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84375rem', color: '#7f1d1d' }}>
                    {demoConfirmation.note} Attached location:{' '}
                    <strong>{demoConfirmation.locationLabel}</strong>. If you are
                    in an emergency, dial <strong>112</strong> or{' '}
                    <strong>100</strong> directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoConfirmation(null)}
                  className={commonStyles.closeBtn}
                  aria-label="Dismiss SOS demo confirmation"
                >
                  <X size={16} />
                </button>
              </div>
            </section>
          ) : null}

          {shareFeedback ? (
            <div className={commonStyles.statusFeedbackInfo} role="status">
              <span>{shareFeedback}</span>
            </div>
          ) : null}

          {/* Location Card */}
          <section className={styles.locationCard} aria-label="Your Live Location preview">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <span
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '999px',
                  backgroundColor: '#fef2f2',
                  color: '#ef4444',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <MapPin size={19} />
              </span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}>
                    Your Live Location
                  </h2>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor:
                        locationState.source === 'BROWSER_GEO' ? '#eef4ff' : '#fef2f2',
                      color:
                        locationState.source === 'BROWSER_GEO' ? '#0b46f6' : '#991b1b',
                    }}
                  >
                    {locationState.source === 'BROWSER_GEO'
                      ? locationState.status === 'ACTIVE_ACCURATE'
                        ? 'Browser GPS (Accurate)'
                        : 'Browser Location (Approximate)'
                      : 'Location Unavailable'}
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-ink-secondary)' }}>
                  {locationState.label}
                </p>
                <p style={{ margin: '4px 0 6px', fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                  {locationState.note}
                </p>
                <button
                  type="button"
                  disabled={locatingGps}
                  onClick={() => void handleRequestBrowserLocation()}
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: 0,
                    color: '#0b46f6',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {locatingGps
                    ? 'Requesting fresh device location...'
                    : 'Request fresh device location →'}
                </button>
              </div>
            </div>

            <LiveLocationPreviewMap
              locationLabel={locationState.label}
              coordinates={locationState.coordinates ?? null}
              kind="sos"
            />
          </section>

          {/* Quick Actions */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className={styles.quickSectionHeader}>
              <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800 }}>
                Quick Actions
              </h2>
              <span className={styles.nonEmergencyTag}>
                Prototype dialer confirmation required
              </span>
            </div>

            <div className={styles.quickGrid}>
              <button
                type="button"
                onClick={() =>
                  setCallConfirm({
                    label: 'Emergency Helpline (112)',
                    dialNumber: '112',
                    description:
                      'Opening the phone dialer prepares a real call to 112. Confirm only if you actually intend to dial.',
                  })
                }
                className={styles.quickCard}
                style={{ backgroundColor: '#fff4f5', borderColor: '#fecdd3' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={styles.quickIconCircle} style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>
                    <ShieldAlert size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                      Call Emergency
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                      Dial 112
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} color="#94a3b8" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setCallConfirm({
                    label: 'Police Assistance (100)',
                    dialNumber: '100',
                    description:
                      'Opening the phone dialer prepares a call to 100. Confirm only if you need real police assistance.',
                  })
                }
                className={styles.quickCard}
                style={{ backgroundColor: '#f3f7ff', borderColor: '#dbeafe' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={styles.quickIconCircle} style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}>
                    <Shield size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                      Call Police
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                      Dial 100
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} color="#94a3b8" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setCallConfirm({
                    label: 'ISHAARA Transport Admin',
                    dialNumber: '+915102440900',
                    description:
                      'Mock Transport Office helpline number for demonstration purposes.',
                  })
                }
                className={styles.quickCard}
                style={{ backgroundColor: '#f0fdf6', borderColor: '#bbf7d0' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={styles.quickIconCircle} style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
                    <Phone size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                      Call Admin
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                      Transport Office
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} color="#94a3b8" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setShowShareDialog(true)}
                className={styles.quickCard}
                style={{ backgroundColor: '#f7f3ff', borderColor: '#e9d5ff' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={styles.quickIconCircle} style={{ backgroundColor: '#f3e8ff', color: '#7e22ce' }}>
                    <Share2 size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-primary)' }}>
                      Share Live Location
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                      With trusted contacts
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} color="#94a3b8" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Trusted Contacts Management */}
          <section className={styles.cardWhite} aria-label="Trusted emergency contacts">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className={styles.quickIconCircle} style={{ backgroundColor: '#dbeafe', color: '#1b6ef3' }}>
                  <Users size={19} aria-hidden="true" />
                </span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Trusted Contacts (Mock)
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                    Manage family or depot contacts for future SOS alerts.
                  </p>
                </div>
              </div>

              <PrimaryButton type="button" variant="driver" size="md" onClick={openAddContact}>
                <Plus size={16} aria-hidden="true" />
                <span>Add Contact</span>
              </PrimaryButton>
            </div>

            {trustedContacts.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                No trusted contacts saved yet. Add a contact above.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {trustedContacts.map((contact) => (
                  <div key={contact.id} className={styles.contactRow}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9375rem' }}>
                        {contact.name}{' '}
                        <span style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#0b46f6' }}>
                          ({contact.relationship})
                        </span>
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: 'var(--color-ink-secondary)' }}>
                        {contact.phone}
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => openEditContact(contact)}
                        className={commonStyles.closeBtn}
                        aria-label={`Edit ${contact.name}`}
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTrustedContact(contact.id)}
                        className={commonStyles.closeBtn}
                        style={{ color: '#dc2626', borderColor: '#fecaca', backgroundColor: '#fef2f2' }}
                        aria-label={`Remove ${contact.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Safety Tips */}
          <section className={styles.cardWhite}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className={styles.quickIconCircle} style={{ backgroundColor: '#fee2e2', color: '#dc2626', width: '36px', height: '36px' }}>
                <Shield size={17} aria-hidden="true" />
              </span>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Safety Tips
              </h2>
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--color-ink-secondary)', fontSize: '0.875rem', lineHeight: 1.65 }}>
              <li>Use SOS only in real emergencies.</li>
              <li>Your location may be shared with authorized contacts once backend dispatch is enabled.</li>
              <li>Stay calm and safe until help arrives.</li>
            </ul>
            {sosLogs.length > 0 ? (
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                Recent frontend demo triggers logged this session: {sosLogs.length}
              </p>
            ) : null}
          </section>
        </PageContainer>
      </main>

      {/* External Dialer Explicit Confirmation Modal */}
      {callConfirm ? (
        <div
          className={commonStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dial-confirm-title"
        >
          <div className={commonStyles.modalCard}>
            <div className={commonStyles.modalHeader}>
              <div>
                <h2 id="dial-confirm-title" className={commonStyles.modalTitle}>
                  Confirm Phone Call: {callConfirm.label}
                </h2>
                <p className={commonStyles.modalSub}>{callConfirm.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setCallConfirm(null)}
                className={commonStyles.closeBtn}
                aria-label="Close call confirmation"
              >
                <X size={16} />
              </button>
            </div>
            <div className={commonStyles.modalActions}>
              <SecondaryButton
                type="button"
                onClick={() => setCallConfirm(null)}
              >
                Cancel
              </SecondaryButton>
              <a
                href={`tel:${callConfirm.dialNumber}`}
                onClick={() => setCallConfirm(null)}
                className={commonStyles.dangerSolidBtn}
                style={{ textDecoration: 'none' }}
              >
                <Phone size={15} aria-hidden="true" />
                Dial {callConfirm.dialNumber}
              </a>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mock Share Location Dialog */}
      {showShareDialog ? (
        <div
          className={commonStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-loc-title"
        >
          <div className={commonStyles.modalCard}>
            <div className={commonStyles.modalHeader}>
              <div>
                <h2 id="share-loc-title" className={commonStyles.modalTitle}>
                  Share Location (Demo Preview)
                </h2>
                <p className={commonStyles.modalSub}>
                  Frontend prototype mode — no coordinates are sent over the
                  network. Select contacts to simulate previewing location sharing:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShareDialog(false)}
                className={commonStyles.closeBtn}
                aria-label="Close share location modal"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: '#f8faff', border: '1px solid #e2e8f4', fontSize: '0.84375rem' }}>
              Location Preview: <strong>{locationState.label}</strong>
            </div>

            <div className={commonStyles.modalActions}>
              <SecondaryButton
                type="button"
                onClick={() => setShowShareDialog(false)}
              >
                Close
              </SecondaryButton>
              <PrimaryButton
                type="button"
                variant="driver"
                size="md"
                onClick={() => {
                  setShowShareDialog(false);
                  setShareFeedback(
                    `Simulated location preview with ${trustedContacts.length} trusted contact(s). (No live transmission performed.)`,
                  );
                }}
              >
                Preview Share
              </PrimaryButton>
            </div>
          </div>
        </div>
      ) : null}

      {/* Add / Edit Trusted Contact Modal */}
      {contactModalMode !== 'CLOSED' ? (
        <div
          className={commonStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <form className={commonStyles.modalCard} onSubmit={handleSaveContact}>
            <div className={commonStyles.modalHeader}>
              <div>
                <h2 id="contact-modal-title" className={commonStyles.modalTitle}>
                  {contactModalMode === 'EDIT'
                    ? 'Edit Trusted Contact'
                    : 'Add Trusted Contact'}
                </h2>
                <p className={commonStyles.modalSub}>
                  Stored in your local browser session for SOS demonstration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalMode('CLOSED')}
                className={commonStyles.closeBtn}
                aria-label="Close contact dialog"
              >
                <X size={16} />
              </button>
            </div>

            {cError ? (
              <div className={commonStyles.restrictionBanner} role="alert">
                <p className={commonStyles.restrictionText}>{cError}</p>
              </div>
            ) : null}

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Contact Name
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="e.g. Sunita Kumar"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--color-border-default)' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Relationship
              <input
                type="text"
                value={cRel}
                onChange={(e) => setCRel(e.target.value)}
                placeholder="e.g. Spouse, Depot Manager"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--color-border-default)' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Phone Number
              <input
                type="tel"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="+91 98765 11223"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--color-border-default)' }}
              />
            </label>

            <div className={commonStyles.modalActions}>
              <SecondaryButton
                type="button"
                onClick={() => setContactModalMode('CLOSED')}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" variant="driver" size="md">
                Save Contact
              </PrimaryButton>
            </div>
          </form>
        </div>
      ) : null}
    </DriverAppShell>
  );
}

