'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  BadgeCheck,
  BarChart2,
  Bell,
  Building2,
  Bus,
  Camera,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  HelpCircle,
  History,
  IndianRupee,
  Route,
  Settings,
  Shield,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { useDriverOps } from '../hooks/useDriverOps';
import { formatInr, getRangeDataset } from '../services/driverOpsService';
import styles from './DriverProfileScreen.module.css';

export function DriverProfileScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData } = useDriverOnboarding();
  const { trips } = useTripCreation();
  const {
    capabilities,
    isOnline,
    activeRouteLabel,
    acceptedRequests,
    unreadNotificationsCount,
    toggleOnline,
    updateProfileSummary,
  } = useDriverOps();

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(
    driverData.basicDetails.fullName || 'Rajesh Kumar',
  );
  const [editPhone, setEditPhone] = useState(
    driverData.basicDetails.mobileNumber || '9876543210',
  );
  const [editRoute, setEditRoute] = useState(activeRouteLabel);
  const [editError, setEditError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Driver Profile Dashboard" />
    );
  }

  const isAgency = capabilities.driverType === 'AGENCY';
  const driverName = driverData.basicDetails.fullName || 'Rajesh Kumar';
  const vehicleNumber = isAgency
    ? driverData.agencySelection?.assignedVehicleLabel ?? 'Pending Agency Assignment'
    : driverData.individualVehicleDetails.registrationNumber || 'UP93 AB 1234';

  const weeklyEarnings = getRangeDataset('THIS_WEEK', acceptedRequests.length);
  const totalTripsCount = weeklyEarnings.completedRides + trips.length;

  const openEditModal = () => {
    setEditName(driverName);
    setEditPhone(driverData.basicDetails.mobileNumber || '9876543210');
    setEditRoute(activeRouteLabel);
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    const res = updateProfileSummary({
      fullName: editName,
      phoneNumber: editPhone,
      activeRouteLabel: editRoute,
    });
    if (!res.ok) {
      setEditError(res.error ?? 'Could not update profile.');
      return;
    }
    setShowEditModal(false);
    setSaveFeedback('Driver profile summary updated (Mock local session).');
  };

  const menuItems = [
    {
      href: APP_ROUTES.driver.notifications,
      title: 'Notifications',
      subtitle: 'Trip updates, passenger alerts, and more',
      icon: Bell,
      iconBg: '#fee2e2',
      iconColor: '#ef4444',
      badge: unreadNotificationsCount,
    },
    {
      href: APP_ROUTES.driver.earnings,
      title: isAgency ? 'Settlements & Earnings' : 'Earnings',
      subtitle: isAgency
        ? 'Authorized agency settlement summary & trip logs'
        : 'View your earnings, trip history and payouts',
      icon: IndianRupee,
      iconBg: '#dcfce7',
      iconColor: '#16a34a',
    },
    {
      href: APP_ROUTES.driver.history,
      title: 'Trip History',
      subtitle: 'All your completed and active campus trips',
      icon: History,
      iconBg: '#dbeafe',
      iconColor: '#1b6ef3',
    },
    {
      href: APP_ROUTES.driver.vehicle,
      title: isAgency ? 'Assigned Vehicle' : 'My Vehicle',
      subtitle: isAgency
        ? 'Agency vehicle assignment & safety checklist'
        : 'Bus details, permit and registration',
      icon: Bus,
      iconBg: '#f3e8ff',
      iconColor: '#9333ea',
    },
    {
      href: APP_ROUTES.driver.documents,
      title: 'My Documents',
      subtitle: 'License, RC, insurance and verification status',
      icon: FileText,
      iconBg: '#fef3c7',
      iconColor: '#d97706',
    },
    {
      href: APP_ROUTES.driver.sos,
      title: 'Emergency & Safety',
      subtitle: 'SOS settings, emergency contacts',
      icon: Shield,
      iconBg: '#fee2e2',
      iconColor: '#dc2626',
    },
    {
      href: APP_ROUTES.driver.support,
      title: 'Help & Support',
      subtitle: 'FAQs, report issues, contact support',
      icon: HelpCircle,
      iconBg: '#e0f2fe',
      iconColor: '#0284c7',
    },
  ];

  return (
    <DriverAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Screen Sub-header with Notifications & Settings */}
          <div className={styles.topSubHeader}>
            <div className={styles.profileTitleGroup}>
              <h1 className={styles.pageTitle}>Driver Profile</h1>
            </div>
            <div className={styles.quickIcons}>
              <Link
                href={APP_ROUTES.driver.notifications}
                className={styles.iconCircle}
                aria-label={`Notifications, ${unreadNotificationsCount} unread`}
              >
                <Bell size={18} aria-hidden="true" />
                {unreadNotificationsCount > 0 ? (
                  <span className={styles.iconBadge}>
                    {unreadNotificationsCount}
                  </span>
                ) : null}
              </Link>
              <Link
                href={APP_ROUTES.driver.settings}
                className={styles.iconCircle}
                aria-label="Driver App Settings"
              >
                <Settings size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {saveFeedback ? (
            <div className={commonStyles.statusFeedbackOk} role="status">
              <span>{saveFeedback}</span>
            </div>
          ) : null}

          {!capabilities.isAuthorizedToOperate ? (
            <section className={commonStyles.restrictionBanner} role="alert">
              <p className={commonStyles.restrictionTitle}>
                Verification / Approval Notice
              </p>
              <p className={commonStyles.restrictionText}>
                {capabilities.restrictionReason}
              </p>
            </section>
          ) : null}

          {/* Main Driver Profile Card */}
          <section className={styles.profileCard}>
            <div className={styles.profileHeaderRow}>
              <div className={styles.driverIdentity}>
                <div className={styles.avatarWrap}>
                  <Image
                    src="/images/driver/driver-profile-avatar.png"
                    alt={`${driverName} profile portrait`}
                    width={76}
                    height={76}
                    className={styles.avatarImg}
                  />
                  <span className={styles.cameraChip} aria-hidden="true">
                    <Camera size={12} />
                  </span>
                </div>

                <div>
                  <div className={styles.nameRow}>
                    <h2 className={styles.driverName}>{driverName}</h2>
                    {capabilities.isDriverApproved ? (
                      <BadgeCheck
                        size={19}
                        color="#1b6ef3"
                        aria-label="Verified driver"
                      />
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={toggleOnline}
                    className={`${styles.statusToggleBtn} ${!isOnline ? styles.statusToggleOffline : ''}`}
                    aria-pressed={isOnline}
                  >
                    <span
                      className={`${styles.statusDot} ${!isOnline ? styles.statusDotOffline : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isOnline ? 'Online' : 'Offline'}</span>
                  </button>

                  <p className={styles.vehicleMeta}>
                    {isAgency ? 'Agency Driver' : 'Individual Driver'} •{' '}
                    {vehicleNumber}
                  </p>
                  <p className={styles.routeMeta}>{activeRouteLabel}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={openEditModal}
                className={styles.editBtn}
              >
                <Edit3 size={14} aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            </div>

            {/* 4 Stat Tiles */}
            <div className={styles.statsGrid}>
              <div className={styles.statTile}>
                <span
                  className={styles.statIconWrap}
                  style={{ backgroundColor: '#f3e8ff', color: '#7c3aed' }}
                  aria-hidden="true"
                >
                  <Route size={17} />
                </span>
                <p className={styles.statValue}>{totalTripsCount}</p>
                <p className={styles.statLabel}>Total Trips</p>
              </div>

              <div className={styles.statTile}>
                <span
                  className={styles.statIconWrap}
                  style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}
                  aria-hidden="true"
                >
                  <Users size={17} />
                </span>
                <p className={styles.statValue}>186</p>
                <p className={styles.statLabel}>Passengers</p>
              </div>

              <div className={styles.statTile}>
                <span
                  className={styles.statIconWrap}
                  style={{ backgroundColor: '#dbeafe', color: '#1b6ef3' }}
                  aria-hidden="true"
                >
                  <Clock size={17} />
                </span>
                <p className={styles.statValue}>96%</p>
                <p className={styles.statLabel}>On Time</p>
              </div>

              <div className={styles.statTile}>
                <span
                  className={styles.statIconWrap}
                  style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}
                  aria-hidden="true"
                >
                  <IndianRupee size={17} />
                </span>
                <p className={styles.statValue}>
                  {capabilities.canViewPersonalEarnings ||
                  capabilities.canViewAgencySettlements
                    ? formatInr(weeklyEarnings.totalInr)
                    : 'Locked'}
                </p>
                <p className={styles.statLabel}>
                  {isAgency ? 'Authorized Payout' : 'Weekly Earnings'}
                </p>
              </div>
            </div>

            {/* Good Performance Banner */}
            <div className={styles.perfBanner}>
              <div className={styles.perfLeft}>
                <span
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '12px',
                    backgroundColor: '#fef3c7',
                    color: '#d97706',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <Trophy size={19} />
                </span>
                <div>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9375rem' }}>
                    Good Performance!
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                    You maintained 96% on-time rate this month (Demo metric).
                  </p>
                </div>
              </div>

              <Link href={APP_ROUTES.driver.earnings} className={styles.viewStatsLink}>
                <BarChart2 size={15} aria-hidden="true" />
                <span>View Stats</span>
              </Link>
            </div>
          </section>

          {/* Conditional Role-Specific Summary Card */}
          {isAgency ? (
            <section className={styles.modeCard} aria-label="Agency driver assignment details">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Building2 size={18} color="#0b46f6" aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    {driverData.agencySelection?.agencyName ?? 'Agency Membership'}
                  </h2>
                </div>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    backgroundColor:
                      driverData.agencyMembershipStatus === 'APPROVED'
                        ? '#ecfdf3'
                        : '#fffbeb',
                    color:
                      driverData.agencyMembershipStatus === 'APPROVED'
                        ? '#0d7a43'
                        : '#b45309',
                  }}
                >
                  Agency: {driverData.agencyMembershipStatus}
                </span>
              </div>

              <div className={styles.modeGrid}>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Assigned Vehicle
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    {driverData.agencySelection?.assignedVehicleLabel ??
                      'Assigned after agency approval'}
                  </p>
                </div>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Assigned Route
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    {driverData.agencySelection?.assignedRouteLabel ?? activeRouteLabel}
                  </p>
                </div>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Agency Contact
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    +91 510 244 0900 (Demo Office)
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className={styles.modeCard} aria-label="Individual driver operations details">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bus size={18} color="#0b46f6" aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Independent Driver Operations
                  </h2>
                </div>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    backgroundColor: '#eef4ff',
                    color: '#0b46f6',
                  }}
                >
                  Individual Mode
                </span>
              </div>

              <div className={styles.modeGrid}>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Personal Vehicle
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    {driverData.individualVehicleDetails.vehicleModel || 'Tata Starbus'} ·{' '}
                    {vehicleNumber}
                  </p>
                </div>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Document Verification
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    {driverData.applicationStatus} (
                    {Object.values(driverData.documents).filter(Boolean).length}{' '}
                    uploaded)
                  </p>
                </div>
                <div className={styles.modeTile}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
                    Personal Payout Mode
                  </p>
                  <p style={{ margin: '2px 0 0', fontWeight: 700, fontSize: '0.875rem' }}>
                    Direct Driver Settlement (Mock)
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Profile Navigation Menu */}
          <nav className={styles.menuList} aria-label="Driver profile shortcuts">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className={styles.menuCard}>
                  <div className={styles.menuLeft}>
                    <span
                      className={styles.menuIcon}
                      style={{
                        backgroundColor: item.iconBg,
                        color: item.iconColor,
                      }}
                      aria-hidden="true"
                    >
                      <Icon size={19} />
                    </span>
                    <div>
                      <p className={styles.menuTitle}>{item.title}</p>
                      <p className={styles.menuSub}>{item.subtitle}</p>
                    </div>
                  </div>
                  <div className={styles.menuRight}>
                    {item.badge && item.badge > 0 ? (
                      <span className={styles.redCount}>{item.badge}</span>
                    ) : null}
                    <ChevronRight size={18} color="#94a3b8" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </nav>
        </PageContainer>
      </main>

      {/* Edit Profile Summary Modal */}
      {showEditModal ? (
        <div
          className={commonStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-modal-title"
        >
          <form className={commonStyles.modalCard} onSubmit={handleSaveEdit}>
            <div className={commonStyles.modalHeader}>
              <div>
                <h2 id="edit-profile-modal-title" className={commonStyles.modalTitle}>
                  Edit Driver Profile Summary
                </h2>
                <p className={commonStyles.modalSub}>
                  Updates your local demo profile name, mobile number, and display route.
                </p>
              </div>
              <button
                type="button"
                className={commonStyles.closeBtn}
                onClick={() => setShowEditModal(false)}
                aria-label="Close edit profile modal"
              >
                <X size={16} />
              </button>
            </div>

            {editError ? (
              <div className={commonStyles.restrictionBanner} role="alert">
                <p className={commonStyles.restrictionText}>{editError}</p>
              </div>
            ) : null}

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Full Name
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={{
                  height: '44px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border-default)',
                  fontSize: '0.9375rem',
                }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Mobile Number
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                style={{
                  height: '44px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border-default)',
                  fontSize: '0.9375rem',
                }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Primary Route Label
              <input
                type="text"
                value={editRoute}
                onChange={(e) => setEditRoute(e.target.value)}
                style={{
                  height: '44px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border-default)',
                  fontSize: '0.9375rem',
                }}
              />
            </label>

            <div className={commonStyles.modalActions}>
              <SecondaryButton
                type="button"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" variant="driver" size="md">
                Save Changes
              </PrimaryButton>
            </div>
          </form>
        </div>
      ) : null}
    </DriverAppShell>
  );
}
