'use client';

import { useState } from 'react';
import {
  Bus,
  Check,
  ChevronRight,
  Clock,
  Flag,
  Headphones,
  LocateFixed,
  Lock,
  MapPin,
  Navigation,
  PhoneCall,
  ShieldAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { PassengerBooking, PassengerSosSession, SosTimelineStepItem } from '../types';
import { ConfirmationDialog } from './ConfirmationDialog';
import commonStyles from './PassengerCommon.module.css';
import animStyles from '@/components/animations/AnimationPrimitives.module.css';

export function SafetyActionCard({
  icon: Icon,
  title,
  description,
  tone = 'default',
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: 'danger' | 'blue' | 'amber' | 'default';
  onClick: () => void;
}) {
  const stylesByTone =
    tone === 'danger'
      ? {
          bg: '#fff3f4',
          border: '#fecdd3',
          iconBg: '#ef3548',
          iconFg: '#ffffff',
          titleFg: '#ef3548',
        }
      : tone === 'amber'
        ? {
            bg: '#ffffff',
            border: '#e6e8f6',
            iconBg: '#fff5e5',
            iconFg: '#d97706',
            titleFg: '#11152f',
          }
        : {
            bg: '#ffffff',
            border: '#e6e8f6',
            iconBg: '#eef0ff',
            iconFg: '#4035f5',
            titleFg: '#11152f',
          };

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        textAlign: 'left',
        padding: '13px 14px',
        borderRadius: '16px',
        backgroundColor: stylesByTone.bg,
        border: `1px solid ${stylesByTone.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '999px',
            backgroundColor: stylesByTone.iconBg,
            color: stylesByTone.iconFg,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
        <div>
          <strong style={{ display: 'block', fontSize: '0.95rem', color: stylesByTone.titleFg }}>
            {title}
          </strong>
          <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
            {description}
          </span>
        </div>
      </div>
      <ChevronRight size={17} color="#777b9b" aria-hidden="true" />
    </button>
  );
}

interface TravelSafetyBottomSheetProps {
  open: boolean;
  booking: PassengerBooking | null;
  liveLocationSharingActive: boolean;
  onClose: () => void;
  onConfirmTriggerSos: (payload: {
    coordinates?: { latitude: number; longitude: number; accuracyMeters?: number };
    locationLabel: string;
    description?: string;
  }) => Promise<{ ok: boolean; errorMessage?: string }>;
  onShareLocation: (enabled: boolean) => void;
  onSubmitReport: (
    category: string,
    description: string,
    bookingId?: string,
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export function TravelSafetyBottomSheet({
  open,
  booking,
  liveLocationSharingActive,
  onClose,
  onConfirmTriggerSos,
  onShareLocation,
  onSubmitReport,
}: TravelSafetyBottomSheetProps) {
  const [subView, setSubView] = useState<'MENU' | 'SUPPORT' | 'REPORT'>('MENU');
  const [showSosConfirm, setShowSosConfirm] = useState(false);
  const [sosBusy, setSosBusy] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [reportCat, setReportCat] = useState('Unsafe driving or speeding');
  const [reportText, setReportText] = useState('');
  const [reportErr, setReportErr] = useState<string | null>(null);
  const [reportBusy, setReportBusy] = useState(false);

  if (!open) return null;

  const resolveLocationAnd = (
    cb: (params: {
      label: string;
      coordinates?: { latitude: number; longitude: number; accuracyMeters?: number };
    }) => Promise<void> | void,
  ) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      void cb({ label: 'Location permission unavailable' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coordinates = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          ...(pos.coords.accuracy ? { accuracyMeters: pos.coords.accuracy } : {}),
        };
        void cb({
          label: `Device GPS (${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)})`,
          coordinates,
        });
      },
      () => {
        void cb({ label: 'Location permission declined — SOS sent without coordinates' });
      },
      { timeout: 5000 },
    );
  };

  const handleShareLocationAction = () => {
    resolveLocationAnd(({ label, coordinates }) => {
      onShareLocation(!liveLocationSharingActive);
      setStatusNote(
        !liveLocationSharingActive
          ? coordinates
            ? `GPS telemetry check active at ${label}.`
            : `${label}.`
          : 'Live location sharing paused.',
      );
    });
  };

  const handleConfirmSos = () => {
    setSosBusy(true);
    setReportErr(null);
    resolveLocationAnd(async ({ label, coordinates }) => {
      const res = await onConfirmTriggerSos({
        coordinates,
        locationLabel: label,
        description: booking
          ? `SOS requested on ride ${booking.pickupName} -> ${booking.destinationName}`
          : 'Passenger emergency SOS request',
      });
      setSosBusy(false);
      if (!res.ok) {
        setReportErr(
          res.errorMessage ??
            'Could not create backend SOS record. Dial 112 / 100 in urgent emergencies.',
        );
        return;
      }
      setShowSosConfirm(false);
    });
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportErr(null);
    setReportBusy(true);
    const res = await onSubmitReport(reportCat, reportText, booking?.id);
    setReportBusy(false);
    if (!res.ok) {
      setReportErr(res.errorMessage ?? 'Please enter at least 10 characters.');
      return;
    }
    setReportText('');
    setSubView('MENU');
    setStatusNote('Safety ticket submitted to ISHAARA Support.');
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="travel-safety-heading"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 55,
          backgroundColor: 'rgba(17, 21, 47, 0.45)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={animStyles.sheetEnter}
          style={{
            width: '100%',
            maxWidth: '580px',
            maxHeight: '90dvh',
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderRadius: '26px 26px 0 0',
            padding: '12px 20px 26px',
            boxShadow: '0 -12px 36px rgba(17, 21, 47, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {/* Drag Handle */}
          <div
            style={{
              width: '44px',
              height: '5px',
              borderRadius: '999px',
              backgroundColor: '#cbd5e1',
              margin: '0 auto 4px',
            }}
            aria-hidden="true"
          />

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '999px',
                  backgroundColor: '#fee2e2',
                  color: '#ef3548',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldAlert size={22} aria-hidden="true" />
              </span>
              <div>
                <h2 id="travel-safety-heading" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#11152f' }}>
                  Travel Safety
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                  Need help during your ride? Use SOS or other safety features.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss Travel Safety panel"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                border: '1px solid #e2e5f3',
                backgroundColor: '#f7f8ff',
                color: '#11152f',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {statusNote ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {statusNote}
            </div>
          ) : null}

          {subView === 'MENU' ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <SafetyActionCard
                  icon={PhoneCall}
                  title="Trigger SOS"
                  description="Get immediate help and open SOS active safety tracking."
                  tone="danger"
                  onClick={() => setShowSosConfirm(true)}
                />

                <SafetyActionCard
                  icon={MapPin}
                  title={
                    liveLocationSharingActive
                      ? 'Sharing Live Location (Active)'
                      : 'Share Live Location'
                  }
                  description="Share your location preview with a configured trusted contact."
                  tone="blue"
                  onClick={handleShareLocationAction}
                />

                <SafetyActionCard
                  icon={Headphones}
                  title="Call Support"
                  description="Talk to our 24×7 safety support team."
                  tone="default"
                  onClick={() => setSubView('SUPPORT')}
                />

                <SafetyActionCard
                  icon={Flag}
                  title="Report an Issue"
                  description="Report unsafe behaviour or any ride problem."
                  tone="amber"
                  onClick={() => setSubView('REPORT')}
                />
              </div>

              <div
                className={commonStyles.softLavenderCard}
                style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
              >
                <span
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '999px',
                    backgroundColor: '#e2e5fb',
                    color: '#4035f5',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Lock size={16} aria-hidden="true" />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.875rem', color: '#11152f' }}>
                    Your safety matters
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: '#5d6480' }}>
                    Your location and ride details are shared with support when
                    emergency workflow APIs are active.
                  </span>
                </div>
              </div>
            </>
          ) : subView === 'SUPPORT' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                24×7 Support Line
              </h3>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#777b9b' }}>
                Confirm below to open your device phone dialer to ISHAARA
                campus safety desk (mock helpline: +91 510 244 0900). In a real
                emergency, dial 112.
              </p>
              <a
                href="tel:+915102440900"
                className={commonStyles.primaryCta}
                style={{ textDecoration: 'none' }}
              >
                <Headphones size={16} aria-hidden="true" />
                <span>Call Support Desk</span>
              </a>
              <button
                type="button"
                onClick={() => setSubView('MENU')}
                className={commonStyles.outlineCta}
              >
                Back to Safety Options
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleReportSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                Report a Safety or Ride Issue
              </h3>
              {reportErr ? (
                <div className={commonStyles.feedbackBannerError} role="alert">
                  {reportErr}
                </div>
              ) : null}
              <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#343a59' }}>
                Issue Category
                <select
                  value={reportCat}
                  onChange={(e) => setReportCat(e.target.value)}
                  style={{
                    marginTop: '6px',
                    width: '100%',
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '12px',
                    border: '1px solid #d5d9f2',
                  }}
                >
                  <option value="Unsafe driving or speeding">
                    Unsafe driving or speeding
                  </option>
                  <option value="Route deviation or unexpected stop">
                    Route deviation or unexpected stop
                  </option>
                  <option value="Driver or passenger behaviour">
                    Driver or passenger behaviour
                  </option>
                  <option value="Vehicle condition concern">
                    Vehicle condition concern
                  </option>
                </select>
              </label>

              <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#343a59' }}>
                Description
                <textarea
                  rows={3}
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  placeholder="Describe what happened..."
                  style={{
                    marginTop: '6px',
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: '1px solid #d5d9f2',
                    fontFamily: 'inherit',
                  }}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setSubView('MENU')}
                  className={commonStyles.outlineCta}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className={commonStyles.primaryCta}
                >
                  {reportBusy ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={showSosConfirm}
        title="Trigger SOS Emergency?"
        description="This activates the SOS emergency tracking preview screen with timer and safety checklist. Note: Real backend emergency dispatch is not yet wired — call 112 in an actual emergency."
        confirmLabel="Activate SOS"
        cancelLabel="Cancel"
        tone="danger"
        busy={sosBusy}
        onCancel={() => setShowSosConfirm(false)}
        onConfirm={handleConfirmSos}
      />
    </>
  );
}

export function EmergencyMap({
  session,
  liveTrackingActive,
  onToggleLiveTracking,
  onRecenter,
}: {
  session: PassengerSosSession;
  liveTrackingActive: boolean;
  onToggleLiveTracking: () => void;
  onRecenter: () => void;
}) {
  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '20px',
        overflow: 'hidden',
        border: '1px solid #e2e5f3',
        backgroundColor: '#ecf2ec',
      }}
      aria-label="SOS Active emergency map"
    >
      {/* Floating Top SOS Alert Pill */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
          backgroundColor: '#fff5f6',
          border: '1px solid #fecdd3',
          borderRadius: '16px',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 8px 20px rgba(17, 21, 47, 0.12)',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '999px',
            backgroundColor: '#fee2e2',
            color: '#ef3548',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ShieldAlert size={16} aria-hidden="true" />
        </span>
        <div>
          <strong style={{ display: 'block', fontSize: '0.84375rem', color: '#ef3548' }}>
            SOS is active
          </strong>
          <span style={{ fontSize: '0.75rem', color: '#5d6480' }}>
            Help workflow active ({session.locationSource === 'BROWSER_GPS' ? 'GPS' : 'Preview'})
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 440 270"
        width="100%"
        height="100%"
        style={{ display: 'block', minHeight: '260px', maxHeight: '340px' }}
        role="img"
        aria-label={`Emergency alert map (${session.locationLabel})`}
      >
        <rect width="440" height="270" fill="#eef4ee" />
        <path
          d="M0 48 L440 88 M0 165 L440 130 M0 230 L440 212 M70 0 L132 270 M220 0 L175 270 M355 0 L310 270"
          stroke="#ffffff"
          strokeWidth="6"
        />
        <rect x="38" y="34" width="54" height="38" rx="6" fill="#d7ecd8" />
        <rect x="330" y="160" width="76" height="44" rx="6" fill="#d7ecd8" />

        {/* Route Path */}
        <path
          d="M90 220 L215 148"
          stroke="#4035f5"
          strokeWidth="5"
          strokeDasharray="8 6"
          strokeLinecap="round"
        />

        {/* Passenger Location Marker */}
        <circle cx="90" cy="220" r="24" fill="rgba(64, 53, 245, 0.16)" />
        <circle cx="90" cy="220" r="10" fill="#ffffff" stroke="#4035f5" strokeWidth="4" />

        {/* Pulsing Red SOS Beacon */}
        <circle cx="220" cy="108" r="46" fill="rgba(239, 53, 72, 0.14)" />
        <circle cx="220" cy="108" r="30" fill="rgba(239, 53, 72, 0.24)" />
        <circle cx="220" cy="108" r="17" fill="#ef3548" stroke="#ffffff" strokeWidth="3" />

        {/* Shuttle Vehicle Icon (Only when journey is linked) */}
        {session.journeyId ? (
          <g transform="translate(215, 148)">
            <circle r="13" fill="#0b46f6" stroke="#ffffff" strokeWidth="2.5" />
          </g>
        ) : null}

        {/* Destination Marker */}
        <circle cx="335" cy="102" r="10" fill="#ef3548" stroke="#ffffff" strokeWidth="3" />
      </svg>

      {/* Pickup & Incident Chips */}
      <div
        style={{
          position: 'absolute',
          left: '12px',
          bottom: '54px',
          backgroundColor: '#ffffff',
          padding: '6px 10px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
          fontSize: '0.75rem',
        }}
      >
        <strong style={{ display: 'block', color: '#11152f' }}>
          ● {session.locationLabel}
        </strong>
        <span style={{ color: '#777b9b' }}>
          {session.locationSource === 'BROWSER_GPS' ? 'GPS Attached' : 'Location Unavailable'}
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          right: '12px',
          top: '96px',
          backgroundColor: '#ffffff',
          padding: '6px 10px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
          fontSize: '0.75rem',
        }}
      >
        <strong style={{ display: 'block', color: '#11152f' }}>
          Status: {session.backendStatus}
        </strong>
        <span style={{ color: '#777b9b' }}>
          Type: {session.incidentType}
        </span>
      </div>

      {/* Bottom Right Map Controls */}
      <div
        style={{
          position: 'absolute',
          right: '12px',
          bottom: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <button
          type="button"
          onClick={onRecenter}
          aria-label="Recenter map to current location"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '999px',
            border: '1px solid #e2e5f3',
            backgroundColor: '#ffffff',
            color: '#4035f5',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(17,21,47,0.12)',
            cursor: 'pointer',
          }}
        >
          <LocateFixed size={17} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleLiveTracking}
          style={{
            padding: '8px 12px',
            borderRadius: '12px',
            border: '1px solid #d5dafc',
            backgroundColor: liveTrackingActive ? '#4035f5' : '#ffffff',
            color: liveTrackingActive ? '#ffffff' : '#3025d9',
            fontSize: '0.78rem',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
            cursor: 'pointer',
          }}
        >
          {session.journeyId ? (
            <Bus size={14} aria-hidden="true" />
          ) : (
            <Navigation size={14} aria-hidden="true" />
          )}
          <span>Live Tracking</span>
        </button>
      </div>
    </div>
  );
}

export function SOSStatusTimeline({
  events,
}: {
  events: readonly SosTimelineStepItem[];
}) {
  return (
    <ol
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {events.map((ev, idx) => {
        const isLast = idx === events.length - 1;
        return (
          <li
            key={ev.id}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              {!isLast ? (
                <span
                  style={{
                    position: 'absolute',
                    left: '13px',
                    top: '28px',
                    bottom: '-14px',
                    width: '2px',
                    backgroundColor: '#b5ebd0',
                  }}
                  aria-hidden="true"
                />
              ) : null}
              <span
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '999px',
                  backgroundColor: ev.done ? '#16a765' : '#4035f5',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {ev.done ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Clock size={14} aria-hidden="true" />
                )}
              </span>
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem', color: '#11152f' }}>
                  {ev.label}
                </strong>
                {ev.subtitle ? (
                  <span style={{ fontSize: '0.8rem', color: '#777b9b' }}>
                    {ev.subtitle}
                  </span>
                ) : null}
              </div>
            </div>

            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#777b9b', flexShrink: 0 }}>
              {ev.timestampLabel}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

