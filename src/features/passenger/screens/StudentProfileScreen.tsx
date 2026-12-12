'use client';

import { PassengerProfileEditor } from '../components/PassengerProfileEditor';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  CreditCard,
  HelpCircle,
  History,
  LogOut,
  MapPin,
  Settings,
  User,
  X,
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
  ProfileHeader,
  ProfileMenuItem,
  ProfileStats,
} from '../components/ProfileComponents';
import { usePassenger } from '../hooks/usePassenger';

const AVATAR_PRESETS = [
  { id: 'av-default', label: 'Campus Portrait', src: '/images/mock-passenger-avatar.png' },
  { id: 'av-rohan', label: 'Student 1', src: '/images/driver/passenger-rohan.png' },
  { id: 'av-priya', label: 'Student 2', src: '/images/driver/passenger-priya.png' },
  { id: 'av-aarav', label: 'Student 3', src: '/images/driver/passenger-aarav.png' },
];

export function StudentProfileScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { state, resetSession } = useAuthSession();
  const {
    unreadNotificationsCount,
    rideHistoryEntries,
    customAvatarUrl,
    setCustomAvatarUrl,
  } = usePassenger();

  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (!guard.authorized || !state.profile) {
    return <AuthRouteGate guard={guard} targetName="Student Profile" />;
  }

  const profile = state.profile;
  const activeAvatar =
    customAvatarUrl ??
    state.googleAvatarUrl ??
    '/images/mock-passenger-avatar.png';

  const completedRides = rideHistoryEntries.filter(
    (r) => r.status === 'COMPLETED',
  );
  const totalMinutes = completedRides.reduce(
    (sum, r) => sum + r.durationMin,
    0,
  );
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const travelTimeLabel = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  const totalKm = Math.round(completedRides.length * 4.2);

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    resetSession();
    router.push(APP_ROUTES.home);
  };

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header */}
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.dashboard)}
                className={commonStyles.backBtn}
                aria-label="Back to Student Home"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <h1 className={commonStyles.pageTitle}>Profile</h1>
            </div>
          </div>

          <ProfileHeader
            name={profile.fullName}
            phone={profile.phoneNumber}
            email={profile.email ?? state.googleEmail}
            avatarUrl={activeAvatar}
            onEditPhoto={() => setShowPhotoModal(true)}
          />

          <ProfileStats
            totalRides={completedRides.length}
            travelTimeLabel={travelTimeLabel}
            distanceKmLabel={`${totalKm} km`}
          />

          {/* 7 Menu Items */}
          <nav
            className={commonStyles.card}
            style={{ padding: 0, overflow: 'hidden' }}
            aria-label="Student profile menu"
          >
            <ProfileMenuItem
              href={APP_ROUTES.passenger.setupProfile}
              title="Personal Information"
              subtitle="Name, phone number, email"
              icon={User}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.savedLocations}
              title="Saved Locations"
              subtitle="Home, College, Frequently used"
              icon={MapPin}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.history}
              title="Ride History"
              subtitle="View your past rides"
              icon={History}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.notifications}
              title="Notifications"
              subtitle="Manage your notification preferences"
              icon={Bell}
              badgeCount={unreadNotificationsCount}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.paymentMethods}
              title="Payment Methods"
              subtitle="UPI, Cards, Wallets"
              icon={CreditCard}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.support}
              title="Help & Support"
              subtitle="FAQs, Contact us"
              icon={HelpCircle}
            />
            <ProfileMenuItem
              href={APP_ROUTES.passenger.settings}
              title="Settings"
              subtitle="App preferences, Privacy, Language"
              icon={Settings}
            />
          </nav>

          <PassengerProfileEditor />

          {/* Logout Action */}
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className={commonStyles.dangerOutlineCta}
            style={{ minHeight: '50px', fontSize: '0.95rem' }}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </PageContainer>
      </main>

      {/* Profile Image Picker Modal */}
      {showPhotoModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 65,
            backgroundColor: 'rgba(17, 21, 47, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div className={commonStyles.card} style={{ width: '100%', maxWidth: '420px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 id="avatar-modal-title" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                Update Profile Image
              </h2>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className={commonStyles.backBtn}
                style={{ width: '32px', height: '32px' }}
                aria-label="Close photo dialog"
              >
                <X size={15} />
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: '0.84375rem', color: '#777b9b' }}>
              Choose a student avatar preview for this session:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setCustomAvatarUrl(preset.src);
                    setShowPhotoModal(false);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '14px',
                    border:
                      activeAvatar === preset.src
                        ? '2px solid #4035f5'
                        : '1px solid #e6e8f6',
                    backgroundColor: '#fafbff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                  }}
                >
                  <Image
                    src={preset.src}
                    alt={preset.label}
                    width={40}
                    height={40}
                    style={{ borderRadius: '999px', objectFit: 'cover' }}
                  />
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#11152f' }}>
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmationDialog
        open={showLogoutConfirm}
        title="Log out of ISHAARA?"
        description="Your current browser session will be cleared and you will be returned to the welcome screen."
        confirmLabel="Yes, Logout"
        cancelLabel="Stay Signed In"
        tone="danger"
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={handleConfirmLogout}
      />
    </PassengerAppShell>
  );
}
