'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  History,
  Navigation,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { isDocumentVerificationDisabled } from '@/config/app';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { formatTime24To12 } from '@/features/trips/schemas/tripSchemas';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { MOCK_EARNINGS_DATASETS } from '../data/mockDriverOpsData';
import { useDriverOps } from '../hooks/useDriverOps';
import { formatInr } from '../services/driverOpsService';

function SubScreenHeader({
  title,
  subtitle,
  backHref = APP_ROUTES.driver.profile,
}: {
  title: string;
  subtitle: string;
  backHref?: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <Link
        href={backHref}
        className={commonStyles.backCircleBtn}
        aria-label="Back to Driver Profile"
      >
        <ArrowLeft size={18} aria-hidden="true" />
      </Link>
      <div>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.6vw, 1.65rem)', fontWeight: 800 }}>
          {title}
        </h1>
        <p style={{ margin: '2px 0 0', fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}

const CARD_STYLE: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid var(--color-border-default)',
  borderRadius: '20px',
  padding: '18px',
  boxShadow: 'var(--shadow-sm)',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
};

export function DriverHistoryScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { trips } = useTripCreation();
  const [filter, setFilter] = useState<'ALL' | 'CREATED' | 'PAST'>('ALL');

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Trip History" />;
  }

  const pastMockTrips = MOCK_EARNINGS_DATASETS.THIS_MONTH.recentTrips;

  return (
    <DriverAppShell activeTab="trips">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubScreenHeader
            title="Trip History"
            subtitle="Voice-created trips, accepted requests, and completed demo rides."
          />

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(['ALL', 'CREATED', 'PAST'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '999px',
                  border: '1px solid var(--color-border-default)',
                  backgroundColor:
                    filter === tab ? 'var(--color-driver-primary)' : '#ffffff',
                  color: filter === tab ? '#ffffff' : 'var(--color-ink-secondary)',
                  fontWeight: 700,
                  fontSize: '0.84375rem',
                  cursor: 'pointer',
                }}
              >
                {tab === 'ALL'
                  ? 'All Trips'
                  : tab === 'CREATED'
                    ? `Session Trips (${trips.length})`
                    : `Completed Log (${pastMockTrips.length})`}
              </button>
            ))}
          </div>

          {filter !== 'PAST' ? (
            <section style={CARD_STYLE}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Navigation size={18} color="#0b46f6" aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Current Session Trips ({trips.length})
                  </h2>
                </div>
                <PrimaryButton href={APP_ROUTES.driver.tripsCreate} variant="driver" size="md">
                  Create New Trip
                </PrimaryButton>
              </div>

              {trips.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                  No trips created or accepted in this session yet. Accept a passenger request or create a voice trip.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {trips.map((trip) => (
                    <div
                      key={trip.id}
                      style={{
                        padding: '12px',
                        borderRadius: '14px',
                        border: '1px solid #e6eefc',
                        backgroundColor: '#f8faff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 800, color: '#0b46f6' }}>
                          {trip.id} · {trip.status}
                        </p>
                        <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                          {trip.pickup.name} → {trip.drop.name}
                        </p>
                        <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                          {formatTime24To12(trip.departureTime)} · {trip.estimatedDistanceKm}
                        </p>
                      </div>
                      <PrimaryButton
                        href={APP_ROUTES.driver.tripDetails(trip.id)}
                        variant="driver"
                        size="md"
                      >
                        Trip Details
                      </PrimaryButton>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {filter !== 'CREATED' ? (
            <section style={CARD_STYLE}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={18} color="#0d9b54" aria-hidden="true" />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                  Completed Rides Ledger (Demo)
                </h2>
              </div>
              {pastMockTrips.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '12px',
                    borderRadius: '14px',
                    border: '1px solid #edf2fb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <p style={{ margin: 0, fontWeight: 800 }}>
                      {item.passengerName} ({item.passengerRoleLabel})
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-secondary)' }}>
                      {item.routeLabel}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      {item.dateLabel} · {item.timeLabel}
                    </p>
                  </div>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#dcfce7',
                      color: '#0d7a43',
                      fontWeight: 800,
                      fontSize: '0.875rem',
                    }}
                  >
                    {formatInr(item.amountInr)}
                  </span>
                </div>
              ))}
            </section>
          ) : null}
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

export function DriverVehicleScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData } = useDriverOnboarding();
  const { capabilities } = useDriverOps();

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Vehicle" />;
  }

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubScreenHeader
            title={capabilities.canManagePersonalVehicle ? 'My Vehicle' : 'Assigned Vehicle'}
            subtitle={
              capabilities.canManagePersonalVehicle
                ? 'Personally operated campus shuttle details & permits.'
                : 'Agency-assigned fleet details and safety assignment.'
            }
          />

          {capabilities.canManagePersonalVehicle ? (
            <section style={CARD_STYLE}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bus size={19} color="#0b46f6" aria-hidden="true" />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                  Personal Vehicle Details
                </h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Vehicle Type</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>{driverData.drivingDetails.preferredVehicleType}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Registration Number</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.individualVehicleDetails.registrationNumber || 'UP93 AB 1234'}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Model &amp; RC</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.individualVehicleDetails.vehicleModel || 'Tata Starbus'} ·{' '}
                    {driverData.individualVehicleDetails.rcNumber || 'RC pending'}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Ownership</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.individualVehicleDetails.ownershipStatus}
                  </p>
                </div>
              </div>
              <div>
                <PrimaryButton href={APP_ROUTES.driver.onboarding} variant="driver" size="md">
                  Update Vehicle Details in Onboarding
                </PrimaryButton>
              </div>
            </section>
          ) : (
            <section style={CARD_STYLE}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={19} color="#0b46f6" aria-hidden="true" />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                  Agency-Assigned Vehicle
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-secondary)' }}>
                Agency drivers operate shuttles allocated by their approved transport agency.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Agency</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.agencySelection?.agencyName ?? 'Pending Agency'}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Assigned Vehicle</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.agencySelection?.assignedVehicleLabel ?? 'Pending Agency Dispatch'}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Assigned Route</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 800 }}>
                    {driverData.agencySelection?.assignedRouteLabel ?? 'Assigned upon approval'}
                  </p>
                </div>
              </div>
            </section>
          )}
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

export function DriverDocumentsScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData, hydrated, syncFromServer } = useDriverOnboarding();
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Documents" />;
  }

  if (!hydrated) {
    return (
      <DriverAppShell activeTab="profile">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <LoadingState label="Restoring uploaded documents from server..." />
          </PageContainer>
        </main>
      </DriverAppShell>
    );
  }

  const uploadedDocs = Object.values(driverData.documents).filter(
    (doc): doc is NonNullable<typeof doc> => doc !== null,
  );

  const handleOpenDocument = async (storageObjectId: string) => {
    setDownloadError(null);
    setOpeningDocId(storageObjectId);
    const res = await driverOnboardingService.getDocumentDownloadUrl(storageObjectId);
    setOpeningDocId(null);
    if (!res.ok || !res.data) {
      setDownloadError(
        res.error ?? 'Unable to generate secure download link for this document.',
      );
      return;
    }
    if (typeof window !== 'undefined') {
      window.open(res.data.downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubScreenHeader
            title="My Documents"
            subtitle="Server-verified driving license, identity document, and driver photo records."
          />

          <section style={CARD_STYLE}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={19} color="#0b46f6" aria-hidden="true" />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                  Verification Status: {driverData.applicationStatus}
                </h2>
              </div>
              <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-ink-muted)' }}>
                License: {driverData.drivingDetails.drivingLicenseNumber || 'Pending entry'}
              </span>
            </div>

            <ErrorMessage message={downloadError} />

            {uploadedDocs.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                {isDocumentVerificationDisabled()
                  ? 'Document verification is currently disabled for the development phase.'
                  : 'No documents uploaded to ISHAARA storage yet.'}
              </p>
            ) : (
              uploadedDocs.map((doc) => (
                <div
                  key={doc.kind}
                  style={{
                    padding: '12px',
                    borderRadius: '14px',
                    border: '1px solid #e6eefc',
                    backgroundColor: '#f8faff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={18} color="#0b46f6" aria-hidden="true" />
                    <div>
                      <p style={{ margin: 0, fontWeight: 800 }}>{doc.kind}</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                        {doc.fileName}
                        {doc.fileSizeBytes > 0
                          ? ` · ${(doc.fileSizeBytes / 1024).toFixed(1)} KB`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        color: doc.uploadState === 'ERROR' ? '#b91c1c' : '#0d7a43',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {doc.alreadySubmitted
                        ? driverData.applicationStatus === 'APPROVED'
                          ? 'Approved on server'
                          : 'Submitted on server'
                        : 'Uploaded to storage'}
                    </span>

                    {doc.storageObjectId ? (
                      <button
                        type="button"
                        disabled={openingDocId === doc.storageObjectId}
                        onClick={() => void handleOpenDocument(doc.storageObjectId!)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '10px',
                          border: '1px solid #c7d7fb',
                          backgroundColor: '#ffffff',
                          color: '#0b46f6',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        <ExternalLink size={13} aria-hidden="true" />
                        <span>
                          {openingDocId === doc.storageObjectId ? 'Opening...' : 'View File'}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {driverData.applicationStatus !== 'APPROVED' ? (
                <PrimaryButton href={APP_ROUTES.driver.onboarding} variant="driver" size="md">
                  Manage Documents
                </PrimaryButton>
              ) : (
                <PrimaryButton
                  type="button"
                  variant="driver"
                  size="md"
                  onClick={() => void syncFromServer()}
                >
                  Refresh Document Status
                </PrimaryButton>
              )}
              <Link href={APP_ROUTES.driver.status} style={{ alignSelf: 'center', fontWeight: 700, color: '#0b46f6', fontSize: '0.875rem' }}>
                View Application Status →
              </Link>
            </div>
          </section>
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

export function DriverSupportScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const [issueText, setIssueText] = useState('');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Help & Support" />;
  }

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubScreenHeader
            title="Help & Support"
            subtitle="Driver FAQs, verification guidance, and frontend support ticket preview."
          />

          <section style={CARD_STYLE}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HelpCircle size={19} color="#0b46f6" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Frequently Asked Questions
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.875rem' }}>
              <div>
                <strong>Why are Agency Requests locked?</strong>
                <p style={{ margin: '3px 0 0', color: 'var(--color-ink-muted)' }}>
                  Both your personal Driver Verification and Agency Membership must be APPROVED before accepting agency shuttles.
                </p>
              </div>
              <div>
                <strong>How do Individual vs Agency earnings differ?</strong>
                <p style={{ margin: '3px 0 0', color: 'var(--color-ink-muted)' }}>
                  Individual drivers see direct ride summaries; Agency drivers see authorized agency settlements without hidden commission rules.
                </p>
              </div>
            </div>
          </section>

          <section style={CARD_STYLE}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
              Report an Issue (Demo Support Form)
            </h2>
            {submittedNote ? (
              <div className={commonStyles.statusFeedbackOk}>{submittedNote}</div>
            ) : null}
            <textarea
              className={commonStyles.textarea}
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
              placeholder="Describe a route, verification, or passenger request issue..."
            />
            <div>
              <PrimaryButton
                type="button"
                variant="driver"
                size="md"
                onClick={() => {
                  if (issueText.trim().length < 5) {
                    setSubmittedNote('Please describe the issue before submitting (at least 5 characters).');
                    return;
                  }
                  setSubmittedNote(`Demo ticket logged locally: "${issueText.trim()}". Backend ticketing will connect in production.`);
                  setIssueText('');
                }}
              >
                Submit Support Request
              </PrimaryButton>
            </div>
          </section>
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

export function DriverSettingsScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { capabilities, isOnline, toggleOnline } = useDriverOps();

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Driver Settings" />;
  }

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubScreenHeader
            title="Driver App Settings"
            subtitle="Availability controls, mode inspection, and safety shortcuts."
          />

          <section style={CARD_STYLE}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={19} color="#0b46f6" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Shift &amp; Account Preferences
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', borderRadius: '14px', backgroundColor: '#f8faff', border: '1px solid #e6eefc' }}>
              <div>
                <p style={{ margin: 0, fontWeight: 800 }}>Availability Status</p>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                  Currently {isOnline ? 'Online (accepting preview requests)' : 'Offline'}
                </p>
              </div>
              <PrimaryButton type="button" variant="driver" size="md" onClick={toggleOnline}>
                Switch to {isOnline ? 'Offline' : 'Online'}
              </PrimaryButton>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', borderRadius: '14px', backgroundColor: '#f8faff', border: '1px solid #e6eefc', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <p style={{ margin: 0, fontWeight: 800 }}>Operating Mode: {capabilities.driverType}</p>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                  Authorized to operate: {capabilities.isAuthorizedToOperate ? 'Yes' : 'Restricted'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <Link href={APP_ROUTES.driver.status} style={{ fontWeight: 700, color: '#0b46f6', fontSize: '0.875rem' }}>
                  Application Status
                </Link>
                <Link href={APP_ROUTES.driver.readiness} style={{ fontWeight: 700, color: '#0b46f6', fontSize: '0.875rem' }}>
                  Readiness Check
                </Link>
              </div>
            </div>
          </section>
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

// Keep unused icon import clean if needed
void Clock;
