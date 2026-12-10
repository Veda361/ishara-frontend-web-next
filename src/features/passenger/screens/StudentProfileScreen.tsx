'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Edit3,
  IdCard,
  LogOut,
  Mail,
  Phone,
  ShieldAlert,
  Ticket,
  Wallet,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';

export function StudentProfileScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { state, resetSession } = useAuthSession();
  const { bookings, walletBalanceInr } = usePassenger();

  if (!guard.authorized || !state.profile) {
    return <AuthRouteGate guard={guard} targetName="Student Profile" />;
  }

  const profile = state.profile;

  const handleSignOut = () => {
    resetSession();
    router.push(APP_ROUTES.home);
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <h1 className={commonStyles.pageTitle}>Student Profile</h1>

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <Image
                  src={
                    state.googleAvatarUrl ?? '/images/mock-passenger-avatar.png'
                  }
                  alt={profile.fullName}
                  width={68}
                  height={68}
                  style={{ borderRadius: '999px', objectFit: 'cover', border: '2px solid #eef0ff' }}
                />
                <div>
                  <span className={commonStyles.pillViolet}>
                    Student / Passenger
                  </span>
                  <h2 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 800 }}>
                    {profile.fullName}
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                    {profile.campus}
                  </p>
                </div>
              </div>

              <Link
                href={APP_ROUTES.passenger.setupProfile}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  backgroundColor: '#eef0ff',
                  color: '#3025d9',
                  fontSize: '0.84375rem',
                  fontWeight: 700,
                }}
              >
                <Edit3 size={14} aria-hidden="true" />
                <span>Edit Profile</span>
              </Link>
            </div>

            <div
              style={{
                marginTop: '16px',
                paddingTop: '14px',
                borderTop: '1px solid #eef0fa',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '12px',
              }}
            >
              {profile.email || state.googleEmail ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Mail size={16} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
                      Google Email
                    </p>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem' }}>
                      {profile.email ?? state.googleEmail}
                    </p>
                  </div>
                </div>
              ) : null}

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Phone size={16} color="#4035f5" aria-hidden="true" />
                <div>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
                    Phone Number
                  </p>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem' }}>
                    {profile.phoneNumber}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Building2 size={16} color="#4035f5" aria-hidden="true" />
                <div>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
                    Campus
                  </p>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem' }}>
                    {profile.campus}
                  </p>
                </div>
              </div>

              {profile.studentId ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <IdCard size={16} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
                      Student ID
                    </p>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem' }}>
                      {profile.studentId}
                    </p>
                  </div>
                </div>
              ) : null}

              {profile.emergencyContact ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldAlert size={16} color="#4035f5" aria-hidden="true" />
                  <div>
                    <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
                      Emergency Contact
                    </p>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem' }}>
                      {profile.emergencyContactName
                        ? `${profile.emergencyContactName} · `
                        : ''}
                      {profile.emergencyContact}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            <div className={commonStyles.card} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Wallet size={20} color="#4035f5" aria-hidden="true" />
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Wallet Balance (Demo)
                </p>
                <p style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800 }}>
                  {formatCurrencyInr(walletBalanceInr, 2)}
                </p>
              </div>
            </div>

            <Link
              href={APP_ROUTES.passenger.myRides}
              className={commonStyles.card}
              style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
            >
              <Ticket size={20} color="#16a765" aria-hidden="true" />
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Total Bookings
                </p>
                <p style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800 }}>
                  {bookings.length}
                </p>
              </div>
            </Link>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className={commonStyles.dangerOutlineCta}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

