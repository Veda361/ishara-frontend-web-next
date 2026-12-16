'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  CreditCard,
  HelpCircle,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { CAMPUS_STOPS } from '../data/campusCatalog';
import { usePassenger } from '../hooks/usePassenger';
import {
  formatCurrencyInr,
  minorToInr,
  passengerService,
  resolveStopCoordinates,
} from '../services/passengerService';
import {
  enableAndRegisterWebPush,
  getBrowserNotificationPermission,
  isWebPushBrowserSupported,
} from '../services/pushNotifications';
import type {
  NotificationPreferenceDto,
  PaymentTransactionDto,
  PushDeviceTokenDto,
  SupportTicketCategory,
  SupportTicketDetailDto,
} from '../types';

function SubHeader({
  title,
  subtitle,
  backHref = APP_ROUTES.passenger.profile,
}: {
  title: string;
  subtitle: string;
  backHref?: string;
}) {
  const router = useRouter();
  return (
    <div className={commonStyles.headerRow}>
      <div className={commonStyles.headerLeft}>
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className={commonStyles.backBtn}
          aria-label="Back to Profile"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <div>
          <h1 className={commonStyles.pageTitle}>{title}</h1>
          <p className={commonStyles.pageSubtitle}>{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

export function SavedLocationsScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    savedLocations,
    addSavedLocation,
    removeSavedLocation,
    updateSearchQuery,
  } = usePassenger();

  const [label, setLabel] = useState('');
  const [selectedStopId, setSelectedStopId] = useState(CAMPUS_STOPS[0]!.id);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Saved Locations" />;
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const stop = CAMPUS_STOPS.find((s) => s.id === selectedStopId);
    if (!label.trim() || !stop) return;
    addSavedLocation(label, stop.name, stop.area);
    setLabel('');
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Quick Campus Stops"
            subtitle="Session stop shortcuts with verified Jhansi coordinates"
          />

          <div className={commonStyles.feedbackBannerInfo} role="status">
            Quick shortcuts stay in session memory for fast ride search.
          </div>

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(savedLocations.length > 0
                ? savedLocations
                : CAMPUS_STOPS.slice(0, 4).map((s) => ({
                    id: s.id,
                    label: s.name,
                    stopName: s.name,
                    area: s.area,
                    tag: 'COLLEGE' as const,
                    coordinates: { latitude: s.latitude, longitude: s.longitude },
                  }))
              ).map((loc) => {
                const isCustom = savedLocations.some((s) => s.id === loc.id);
                return (
                  <div
                    key={loc.id}
                    style={{
                      padding: '12px',
                      borderRadius: '14px',
                      border: '1px solid #e6e8f6',
                      backgroundColor: '#fafbff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <MapPin size={18} color="#4035f5" aria-hidden="true" />
                      <div>
                        <strong style={{ color: '#11152f' }}>{loc.label}</strong>
                        <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                          {loc.stopName} · {loc.area}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const coords =
                            loc.coordinates ??
                            resolveStopCoordinates(loc.id, loc.stopName);
                          updateSearchQuery({
                            destinationId: loc.id,
                            destinationName: loc.stopName,
                            destinationArea: loc.area,
                            destinationCoordinates: coords,
                          });
                          router.push(APP_ROUTES.passenger.search);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          border: '1px solid #d5dafc',
                          backgroundColor: '#eef0ff',
                          color: '#3025d9',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Set as Destination
                      </button>
                      {isCustom ? (
                        <button
                          type="button"
                          onClick={() => removeSavedLocation(loc.id)}
                          aria-label={`Delete ${loc.label}`}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '999px',
                            border: '1px solid #fecdd3',
                            backgroundColor: '#fff3f4',
                            color: '#ef3548',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <form onSubmit={handleAdd} className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
              Add Session Stop Shortcut
            </h2>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Shortcut Label (e.g. Morning Hostel Gate)"
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
              required
            />
            <select
              aria-label="Campus stop"
              value={selectedStopId}
              onChange={(e) => setSelectedStopId(e.target.value)}
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', backgroundColor: '#ffffff' }}
            >
              {CAMPUS_STOPS.map((stop) => (
                <option key={stop.id} value={stop.id}>
                  {stop.name} — {stop.area}
                </option>
              ))}
            </select>
            <button type="submit" className={commonStyles.primaryCta}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Shortcut</span>
            </button>
          </form>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

export function PassengerPaymentMethodsScreen() {
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const [payments, setPayments] = useState<PaymentTransactionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    setLoading(true);
    void passengerService.listMyPayments(1, 30, controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.errorMessage ?? 'Unable to load payment history.');
        return;
      }
      setPayments(res.items);
    });
    return () => controller.abort();
  }, [guard.authorized]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Payments & Receipts" />;
  }

  const capturedPayments = payments.filter((p) => p.status === 'CAPTURED');
  const totalSpentInr = capturedPayments.reduce(
    (sum, p) => sum + minorToInr(p.amountMinorUnits),
    0,
  );

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Payments &amp; Receipts"
            subtitle="Verified Razorpay payment history and refund status"
          />

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#eef0ff', color: '#4035f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={22} aria-hidden="true" />
                </span>
                <div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    Total Verified Payments
                  </p>
                  <strong style={{ fontSize: '1.375rem', color: '#11152f' }}>
                    {formatCurrencyInr(totalSpentInr, 2)}
                  </strong>
                </div>
              </div>
              <span className={commonStyles.pillGreen}>
                {capturedPayments.length} captured transaction(s)
              </span>
            </div>
          </section>

          {errorMsg ? (
            <div className={commonStyles.feedbackBannerError} role="alert">
              {errorMsg}
            </div>
          ) : null}

          <section className={commonStyles.card}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>
              Payment History
            </h2>

            {loading ? (
              <p style={{ margin: 0, color: '#777b9b' }}>Loading transactions...</p>
            ) : payments.length === 0 ? (
              <p style={{ margin: 0, color: '#777b9b', fontSize: '0.9rem' }}>
                No payment transactions recorded yet. Payments unlock after a driver accepts your ride request.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    style={{
                      padding: '12px',
                      borderRadius: '14px',
                      border: '1px solid #e6e8f6',
                      backgroundColor: '#fafbff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong style={{ color: '#11152f', display: 'block' }}>
                        {formatCurrencyInr(minorToInr(payment.amountMinorUnits), 2)} ·{' '}
                        {payment.providerName.toUpperCase()}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: '#777b9b' }}>
                        Order: {payment.providerOrderId} ·{' '}
                        {new Date(payment.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        className={
                          payment.status === 'CAPTURED'
                            ? commonStyles.pillGreen
                            : payment.status === 'FAILED'
                              ? commonStyles.pillRed
                              : commonStyles.pillAmber
                        }
                      >
                        {payment.status}
                      </span>
                      <Link
                        href={
                          payment.status === 'CAPTURED'
                            ? APP_ROUTES.passenger.paymentSuccess(payment.bookingId)
                            : APP_ROUTES.passenger.payment(payment.bookingId)
                        }
                        style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4035f5' }}
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

export function PassengerSupportScreen() {
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { supportTickets, refreshSupportTickets, createSupportTicket } =
    usePassenger();

  const [category, setCategory] =
    useState<SupportTicketCategory>('BOOKING_ISSUE');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<SupportTicketDetailDto | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshSupportTickets(controller.signal);
    return () => controller.abort();
  }, [guard.authorized, refreshSupportTickets]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Help & Support" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setStatus(null);
    const res = await createSupportTicket({
      category,
      subject: subject.trim(),
      description: description.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setStatus(
        res.errorMessage ??
          'Please enter a subject (5+ chars) and detailed description (10+ chars).',
      );
      return;
    }
    setSubject('');
    setDescription('');
    setStatus(`Support ticket ${res.ticket?.id ?? ''} created.`);
  };

  const handleToggleDetail = async (ticketId: string) => {
    if (selectedDetail?.id === ticketId) {
      setSelectedDetail(null);
      return;
    }
    const detail = await passengerService.getSupportTicket(ticketId);
    if (detail) {
      setSelectedDetail(detail);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail || !replyText.trim() || replySending) return;
    setReplySending(true);
    try {
      const msg = await passengerService.addSupportTicketMessage(
        selectedDetail.id,
        replyText.trim(),
      );
      setSelectedDetail((prev) =>
        prev ? { ...prev, messages: [...prev.messages, msg] } : null,
      );
      setReplyText('');
    } finally {
      setReplySending(false);
    }
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Help &amp; Support"
            subtitle="Create support tickets and track live support responses"
          />

          <form onSubmit={handleSubmit} className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HelpCircle size={18} color="#4035f5" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Create Support Ticket
              </h2>
            </div>

            {status ? <div className={commonStyles.feedbackBannerInfo}>{status}</div> : null}

            <select
              aria-label="Ticket category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', backgroundColor: '#ffffff' }}
            >
              <option value="BOOKING_ISSUE">Booking Issue</option>
              <option value="PAYMENT_REFUND">Payment / Refund</option>
              <option value="SAFETY_INCIDENT">Safety Incident</option>
              <option value="DRIVER_BEHAVIOR">Driver Behavior</option>
              <option value="ACCOUNT_VERIFICATION">Account Verification</option>
              <option value="APP_BUG">App Bug</option>
              <option value="OTHER">Other</option>
            </select>

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (min 5 characters)"
              minLength={5}
              maxLength={160}
              required
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
            />

            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your ride, payment, or account question (min 10 characters)..."
              minLength={10}
              maxLength={3000}
              required
              style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid #d5d9f2', fontFamily: 'inherit' }}
            />
            <button type="submit" disabled={submitting} className={commonStyles.primaryCta}>
              {submitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}
            </button>
          </form>

          <section className={commonStyles.card}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>
              My Support Tickets ({supportTickets.length})
            </h2>

            {supportTickets.length === 0 ? (
              <p style={{ margin: 0, color: '#777b9b', fontSize: '0.875rem' }}>
                You have no submitted support tickets.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {supportTickets.map((t) => {
                  const open = selectedDetail?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      style={{
                        padding: '12px',
                        borderRadius: '14px',
                        border: '1px solid #e6e8f6',
                        backgroundColor: '#fafbff',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleDetail(t.id)}
                        style={{
                          width: '100%',
                          border: 0,
                          background: 'transparent',
                          padding: 0,
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <strong style={{ color: '#11152f', display: 'block' }}>
                            {t.subject}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: '#777b9b' }}>
                            {t.category} · Priority: {t.priority} · {t.status}
                          </span>
                        </div>
                        <ChevronDown size={16} color="#5d6480" aria-hidden="true" />
                      </button>

                      {open && selectedDetail ? (
                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e6e8f6' }}>
                          {selectedDetail.resolutionSummary ? (
                            <div className={commonStyles.feedbackBannerInfo} style={{ marginBottom: '10px' }}>
                              Resolution: {selectedDetail.resolutionSummary}
                            </div>
                          ) : null}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                            {selectedDetail.messages.map((m) => (
                              <div
                                key={m.id}
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: '10px',
                                  backgroundColor: m.isFromStaff ? '#eef0ff' : '#ffffff',
                                  border: '1px solid #e6e8f6',
                                  fontSize: '0.84rem',
                                }}
                              >
                                <strong style={{ fontSize: '0.75rem', color: '#4035f5', display: 'block' }}>
                                  <MessageSquare size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                  {m.isFromStaff ? 'ISHAARA Support Staff' : 'You'}
                                </strong>
                                <span>{m.body}</span>
                              </div>
                            ))}
                          </div>

                          {selectedDetail.status !== 'CLOSED' ? (
                            <form onSubmit={handleSendReply} style={{ display: 'flex', gap: '8px' }}>
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Reply on this ticket..."
                                style={{ flex: 1, height: '38px', padding: '0 10px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
                                required
                              />
                              <button
                                type="submit"
                                disabled={replySending}
                                className={commonStyles.primaryCta}
                                style={{ width: 'auto', padding: '0 14px', minHeight: '38px' }}
                              >
                                <Send size={14} aria-hidden="true" />
                                <span>{replySending ? '...' : 'Reply'}</span>
                              </button>
                            </form>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

export function PassengerSettingsScreen() {
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const [prefs, setPrefs] = useState<NotificationPreferenceDto | null>(null);
  const [tokens, setTokens] = useState<PushDeviceTokenDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  const loadSettings = async (signal?: AbortSignal) => {
    const [loadedPrefs, loadedTokens] = await Promise.all([
      passengerService.getNotificationPreferences(signal),
      passengerService.listDeviceTokens(signal),
    ]);
    if (signal?.aborted) return;
    if (loadedPrefs) setPrefs(loadedPrefs);
    setTokens(loadedTokens);
    setLoading(false);
  };

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void loadSettings(controller.signal);
    return () => controller.abort();
  }, [guard.authorized]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Student App Settings" />;
  }

  const togglePref = async (
    key:
      | 'journeyUpdates'
      | 'messagesEnabled'
      | 'supportUpdates'
      | 'ratingReminders'
      | 'emailEnabled'
      | 'pushEnabled',
  ) => {
    if (!prefs) return;
    const nextVal = !prefs[key];
    setPrefs({ ...prefs, [key]: nextVal });
    try {
      const updated = await passengerService.updateNotificationPreferences({
        [key]: nextVal,
      });
      setPrefs(updated);
      setStatusMsg('Notification preferences saved.');
    } catch {
      setPrefs({ ...prefs });
      setStatusMsg('Could not update notification preferences.');
    }
  };

  const handleEnablePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    const res = await enableAndRegisterWebPush('ISHAARA Student Settings');
    setPushBusy(false);
    setStatusMsg(res.message);
    if (res.ok) {
      await loadSettings();
    }
  };

  const handleRevokeToken = async (tokenId: string) => {
    try {
      await passengerService.revokeDeviceToken(tokenId);
      setStatusMsg('Device push token revoked.');
      await loadSettings();
    } catch {
      setStatusMsg('Unable to revoke device token.');
    }
  };

  const perm = getBrowserNotificationPermission();

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Settings"
            subtitle="Authoritative notification preferences &amp; Firebase Web Push devices"
          />

          {statusMsg ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {statusMsg}
            </div>
          ) : null}

          <section className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {loading || !prefs ? (
              <p style={{ margin: 0, color: '#777b9b' }}>Loading preferences...</p>
            ) : (
              (
                [
                  ['journeyUpdates', 'Journey & Booking Updates', 'Driver acceptance, trip status, and arrival updates'],
                  ['messagesEnabled', 'Driver Chat Messages', 'Alerts when your driver sends a booking message'],
                  ['supportUpdates', 'Support Ticket Updates', 'Notifications when support replies'],
                  ['ratingReminders', 'Trip Rating Reminders', 'Post-ride rating reminders'],
                  ['emailEnabled', 'Email Notifications', 'Receive confirmations via verified email'],
                  ['pushEnabled', 'Firebase Push Alerts', 'Real-time Web Push delivery for registered browsers'],
                ] as const
              ).map(([key, label, desc]) => {
                const enabled = Boolean(prefs[key]);
                return (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Settings size={18} color="#4035f5" aria-hidden="true" />
                      <div>
                        <strong style={{ display: 'block', color: '#11152f' }}>
                          {label}
                        </strong>
                        <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                          {desc}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => void togglePref(key)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '999px',
                        border: 0,
                        backgroundColor: enabled ? '#16a765' : '#e2e5f3',
                        color: enabled ? '#ffffff' : '#5d6480',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {enabled ? 'Enabled' : 'Muted'}
                    </button>
                  </div>
                );
              })
            )}
          </section>

          <section className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bell size={18} color="#4035f5" aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block', color: '#11152f' }}>
                    Browser Web Push Registration
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: '#777b9b' }}>
                    Browser permission: {perm}
                  </span>
                </div>
              </div>
              {isWebPushBrowserSupported() ? (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => void handleEnablePush()}
                  className={commonStyles.primaryCta}
                  style={{ width: 'auto', padding: '0 16px', minHeight: '38px' }}
                >
                  {pushBusy ? 'Registering...' : 'Register This Browser'}
                </button>
              ) : null}
            </div>

            {tokens.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {tokens.map((tok) => (
                  <div
                    key={tok.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: '1px solid #e6e8f6',
                      backgroundColor: '#fafbff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Smartphone size={16} color="#4035f5" aria-hidden="true" />
                      <div>
                        <strong style={{ fontSize: '0.85rem', color: '#11152f' }}>
                          {tok.deviceLabel ?? `${tok.platform} (${tok.providerName})`}
                        </strong>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: '#777b9b' }}>
                          {tok.isActive ? 'Active' : 'Revoked'} · {new Date(tok.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                    </div>
                    {tok.isActive ? (
                      <button
                        type="button"
                        onClick={() => void handleRevokeToken(tok.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: '1px solid #fecdd3',
                          backgroundColor: '#fff3f4',
                          color: '#ef3548',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Revoke
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#777b9b' }}>
                No push device tokens registered yet.
              </p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderRadius: '12px', backgroundColor: '#f7f8ff' }}>
              <ShieldCheck size={18} color="#16a765" aria-hidden="true" />
              <span style={{ fontSize: '0.84375rem', color: '#5d6480' }}>
                Role-isolated Student account (`PASSENGER`): Driver and admin
                consoles remain blocked for student sessions.
              </span>
            </div>
          </section>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}
