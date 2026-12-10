'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  Globe,
  HelpCircle,
  MapPin,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';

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
  const [stopName, setStopName] = useState('');
  const [area, setArea] = useState('Jhansi, Uttar Pradesh');

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Saved Locations" />;
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !stopName.trim()) return;
    addSavedLocation(label, stopName, area);
    setLabel('');
    setStopName('');
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Saved Locations"
            subtitle="Home, college, and frequently used campus shuttle stops"
          />

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {savedLocations.map((loc) => (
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
                        updateSearchQuery({
                          destinationId: loc.id,
                          destinationName: loc.stopName,
                          destinationArea: loc.area,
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
                  </div>
                </div>
              ))}
            </div>
          </section>

          <form onSubmit={handleAdd} className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
              Add New Saved Stop
            </h2>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. Library, Coaching Center)"
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
              required
            />
            <input
              type="text"
              value={stopName}
              onChange={(e) => setStopName(e.target.value)}
              placeholder="Stop name (e.g. Elite Chauraha)"
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
              required
            />
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Area / City"
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2' }}
            />
            <button type="submit" className={commonStyles.primaryCta}>
              <Plus size={16} aria-hidden="true" />
              <span>Save Location</span>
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
  const { walletBalanceInr, bookings } = usePassenger();

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Payment Methods" />;
  }

  const paidCount = bookings.filter((b) => b.paymentStatus === 'PAID').length;

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Payment Methods"
            subtitle="Campus Wallet summary and supported gateway checkout options"
          />

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#eef0ff', color: '#4035f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Wallet size={22} aria-hidden="true" />
                </span>
                <div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    ISHAARA Campus Wallet (Mock Balance)
                  </p>
                  <strong style={{ fontSize: '1.375rem', color: '#11152f' }}>
                    {formatCurrencyInr(walletBalanceInr, 2)}
                  </strong>
                </div>
              </div>
              <span className={commonStyles.pillGreen}>
                {paidCount} verified ride payment(s)
              </span>
            </div>
          </section>

          <section className={commonStyles.card}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>
              Supported Payment Channels
            </h2>
            <ul style={{ margin: 0, paddingLeft: '18px', color: '#5d6480', lineHeight: 1.8, fontSize: '0.9rem' }}>
              <li>UPI (Google Pay, PhonePe, Paytm, BHIM)</li>
              <li>ISHAARA Student Wallet</li>
              <li>Debit / Credit Cards (processed via gateway; never stored locally)</li>
              <li>Net Banking &amp; Cash (when enabled per shuttle)</li>
            </ul>
            <div style={{ marginTop: '14px' }}>
              <Link href={APP_ROUTES.passenger.myRides} className={commonStyles.outlineCta}>
                <CreditCard size={16} aria-hidden="true" />
                <span>View Bookings &amp; Pay Pending Fares</span>
              </Link>
            </div>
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
  const { submitSafetyReport } = usePassenger();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Help & Support" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await submitSafetyReport('Student Support Inquiry', message);
    if (!res.ok) {
      setStatus(res.errorMessage ?? 'Enter at least 5 characters.');
      return;
    }
    setMessage('');
    setStatus('Support inquiry recorded in local demo queue.');
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Help & Support"
            subtitle="Student FAQs, safety help, and support ticket submission"
          />

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <HelpCircle size={18} color="#4035f5" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Student Commute FAQs
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.875rem', color: '#5d6480' }}>
              <div>
                <strong style={{ color: '#11152f' }}>How do I trigger SOS during an active trip?</strong>
                <p style={{ margin: '2px 0 0' }}>
                  Open My Rides and tap Travel Safety to share live location or activate SOS tracking.
                </p>
              </div>
              <div>
                <strong style={{ color: '#11152f' }}>When can I pay for a ride request?</strong>
                <p style={{ margin: '2px 0 0' }}>
                  Pay Fare unlocks once your ride request is confirmed/accepted.
                </p>
              </div>
            </div>
          </section>

          <form onSubmit={handleSubmit} className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
              Contact Support
            </h2>
            {status ? <div className={commonStyles.feedbackBannerInfo}>{status}</div> : null}
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your ride, payment, or account question..."
              style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid #d5d9f2', fontFamily: 'inherit' }}
            />
            <button type="submit" className={commonStyles.primaryCta}>
              Submit Support Request
            </button>
          </form>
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
  const [rideAlertsEnabled, setRideAlertsEnabled] = useState(true);
  const [language, setLanguage] = useState('English (India)');

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Student App Settings" />;
  }

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <SubHeader
            title="Settings"
            subtitle="App preferences, privacy, and commute notification toggles"
          />

          <section className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Settings size={18} color="#4035f5" aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block', color: '#11152f' }}>
                    Shuttle Arrival Notifications
                  </strong>
                  <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                    Alert when driver accepts or approaches pickup
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={rideAlertsEnabled}
                onClick={() => setRideAlertsEnabled((v) => !v)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: 0,
                  backgroundColor: rideAlertsEnabled ? '#16a765' : '#e2e5f3',
                  color: rideAlertsEnabled ? '#ffffff' : '#5d6480',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {rideAlertsEnabled ? 'Enabled' : 'Muted'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Globe size={18} color="#4035f5" aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block', color: '#11152f' }}>
                    App Language
                  </strong>
                  <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                    Display preference for student screens
                  </span>
                </div>
              </div>
              <select
                aria-label="Select app language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{ padding: '7px 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 700 }}
              >
                <option value="English (India)">English (India)</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>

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

