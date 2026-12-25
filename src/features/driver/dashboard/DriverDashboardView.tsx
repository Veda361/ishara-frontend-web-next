'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Building2,
  Bus,
  ClipboardCheck,
  Clock,
  FileText,
  IndianRupee,
  Mic,
  Navigation,
  Plus,
  ShieldAlert,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { RoleBadge } from '@/components/auth/RoleBadge';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  canAccessDriverDashboard,
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import statusStyles from '@/features/driver-onboarding/screens/StatusScreens.module.css';
import { useDriverOps } from '@/features/driver-ops/hooks/useDriverOps';
import {
  DriverAppShell,
  type DriverNavTab,
} from '@/features/driver/components/DriverAppShell';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { formatTime24To12 } from '@/features/trips/schemas/tripSchemas';
import { PASSENGER_CATEGORY_LABELS } from '@/features/trips/constants';
import styles from './DriverDashboardView.module.css';

export function DriverDashboardView() {
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'DRIVER_CONDUCTOR',
    requireApprovedDriver: true,
  });
  const {
    data,
    hydrated: driverHydrated,
    serverError,
    syncFromServer,
  } = useDriverOnboarding();
  const { trips } = useTripCreation();
  const { pendingRequestsCount, unreadNotificationsCount } = useDriverOps();

  const [activeTab, setActiveTab] = useState<DriverNavTab>('trips');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (
      tabParam === 'home' ||
      tabParam === 'requests' ||
      tabParam === 'trips' ||
      tabParam === 'profile'
    ) {
      setActiveTab(tabParam);
    }
  }, []);

  if (!guard.authorized) {
    return (
      <AuthRouteGate
        guard={guard}
        targetName="Driver & Conductor Dashboard"
      />
    );
  }

  // Wait for DriverOnboardingProvider hydration before checking dashboard eligibility so approved drivers never flash a false lock screen.
  if (!driverHydrated) {
    return (
      <OnboardingShell maxWidth="sm">
        <LoadingState label="Loading your verified driver workspace..." />
      </OnboardingShell>
    );
  }

  if (serverError && !canAccessDriverDashboard(data)) {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={statusStyles.heroBanner} role="alert">
          <span className={statusStyles.badgePending}>SYNC ISSUE</span>
          <h1 className={statusStyles.heading}>Unable to Load Driver Details</h1>
          <p className={statusStyles.subtitle}>{serverError}</p>
          <PrimaryButton
            type="button"
            variant="driver"
            size="lg"
            onClick={() => void syncFromServer()}
          >
            Retry Driver Sync
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  // Never allow unapproved / pending agency / unconfirmed readiness drivers into dashboard
  if (!canAccessDriverDashboard(data)) {
    const resumePath = getDriverResumeDestination(data);
    return (
      <OnboardingShell maxWidth="sm">
        <div className={statusStyles.heroBanner}>
          <span className={statusStyles.badgePending}>ONBOARDING INCOMPLETE</span>
          <h1 className={statusStyles.heading}>Dashboard Access Locked</h1>
          <p className={statusStyles.subtitle}>
            {data.applicationStatus === 'DRAFT'
              ? 'Complete and submit your driver onboarding before accessing the Driver Dashboard.'
              : data.applicationStatus !== 'APPROVED'
                ? 'Your driver verification is not approved yet.'
                : data.driverType === 'AGENCY' &&
                    data.agencyMembershipStatus !== 'APPROVED'
                  ? 'Your agency membership must be approved before accessing Agency Driver operations.'
                  : 'Complete your Driver Readiness checklist before starting trips.'}
          </p>
          <PrimaryButton href={resumePath} variant="driver" size="lg">
            Continue to Required Step
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  const isAgency = data.driverType === 'AGENCY';
  const driverName = data.basicDetails.fullName || 'Driver';
  const vehicleSummary = isAgency
    ? data.agencySelection?.assignedVehicleLabel ?? 'Agency Assigned Shuttle'
    : `${data.individualVehicleDetails.vehicleModel || 'Personal Shuttle'} · ${data.individualVehicleDetails.registrationNumber}`;

  return (
    <DriverAppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      driverTypeBadge={isAgency ? 'Agency Driver' : 'Individual Driver'}
    >
      <main className={styles.main}>
        <PageContainer className={styles.container}>
          {/* Driver Welcome & Voice Trip Quick Action Banner */}
          <section className={styles.heroCard}>
            <div className={styles.heroTop}>
              <RoleBadge role="DRIVER_CONDUCTOR" />
              <span className={styles.vehiclePill}>
                <Bus size={14} aria-hidden="true" />
                <span>{vehicleSummary}</span>
              </span>
            </div>

            <div className={styles.heroContent}>
              <div>
                <h1 className={styles.heading}>
                  {isAgency
                    ? `${data.agencySelection?.agencyName ?? 'Agency'} Operations`
                    : `Welcome back, ${driverName}`}
                </h1>
                <p className={styles.subtitle}>
                  {isAgency
                    ? `Verified Agency Driver · Assigned route: ${data.agencySelection?.assignedRouteLabel ?? 'Campus Route'}.`
                    : 'Verified Independent Individual Driver · Create and manage your campus shuttle trips.'}
                </p>
              </div>

              <PrimaryButton
                href={APP_ROUTES.driver.tripsCreate}
                variant="driver"
                size="lg"
                className={styles.voiceCta}
              >
                <Mic size={19} aria-hidden="true" />
                <span>Create Trip</span>
              </PrimaryButton>
            </div>

            <div className={styles.profileFooter}>
              <Link href={APP_ROUTES.driver.requests} className={styles.textLink}>
                <FileText size={15} aria-hidden="true" />
                <span>Passenger Requests ({pendingRequestsCount})</span>
              </Link>
              <Link href={APP_ROUTES.driver.earnings} className={styles.textLink}>
                <IndianRupee size={15} aria-hidden="true" />
                <span>Earnings</span>
              </Link>
              <Link href={APP_ROUTES.driver.notifications} className={styles.textLink}>
                <Bell size={15} aria-hidden="true" />
                <span>Notifications ({unreadNotificationsCount})</span>
              </Link>
              <Link href={APP_ROUTES.driver.profile} className={styles.textLink}>
                <UserCheck size={15} aria-hidden="true" />
                <span>Profile</span>
              </Link>
              <Link href={APP_ROUTES.driver.sos} className={styles.textLink}>
                <ShieldAlert size={15} color="#dc2626" aria-hidden="true" />
                <span style={{ color: '#dc2626' }}>Emergency SOS</span>
              </Link>
            </div>
          </section>

          {/* Trips Section (Primary focus when activeTab === 'trips' or 'home') */}
          {(activeTab === 'trips' || activeTab === 'home') && (
            <section className={styles.sectionCard} aria-labelledby="driver-trips-heading">
              <div className={styles.sectionHeader}>
                <div>
                  <h2 id="driver-trips-heading" className={styles.sectionTitle}>
                    Trips &amp; Voice Dispatch
                  </h2>
                  <p className={styles.sectionSub}>
                    Create a new trip using the Voice Agent or manual entry, then
                    launch navigation preview.
                  </p>
                </div>

                <PrimaryButton
                  href={APP_ROUTES.driver.tripsCreate}
                  variant="driver"
                  size="md"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>New Trip</span>
                </PrimaryButton>
              </div>

              {trips.length === 0 ? (
                <div className={styles.emptyTrips}>
                  <span className={styles.emptyIcon} aria-hidden="true">
                    <Mic size={22} />
                  </span>
                  <h3 className={styles.emptyTitle}>No active trips created yet</h3>
                  <p className={styles.emptyText}>
                    Tap the microphone or Create Trip button to set up pickup,
                    drop, departure time, and route preference in seconds.
                  </p>
                  <PrimaryButton
                    href={APP_ROUTES.driver.tripsCreate}
                    variant="driver"
                    size="md"
                  >
                    <Mic size={16} aria-hidden="true" />
                    <span>Create Trip with Voice Agent</span>
                  </PrimaryButton>
                </div>
              ) : (
                <ul className={styles.tripList}>
                  {trips.map((trip) => (
                    <li key={trip.id} className={styles.tripCard}>
                      <div className={styles.tripTop}>
                        <span className={styles.tripId}>{trip.id}</span>
                        <span className={styles.tripStatus}>{trip.status}</span>
                      </div>

                      <div className={styles.tripRoute}>
                        <div className={styles.routeStop}>
                          <span className={styles.dotPickup} aria-hidden="true" />
                          <div>
                            <p className={styles.stopName}>{trip.pickup.name}</p>
                            <p className={styles.stopAddr}>{trip.pickup.address}</p>
                          </div>
                        </div>
                        <div className={styles.routeStop}>
                          <span className={styles.dotDrop} aria-hidden="true" />
                          <div>
                            <p className={styles.stopName}>{trip.drop.name}</p>
                            <p className={styles.stopAddr}>{trip.drop.address}</p>
                          </div>
                        </div>
                      </div>

                      <div className={styles.tripMetaRow}>
                        <span>
                          <Clock size={13} aria-hidden="true" />{' '}
                          {formatTime24To12(trip.departureTime)}
                        </span>
                        <span>
                          {PASSENGER_CATEGORY_LABELS[trip.passengerCategory]}
                        </span>
                        <span>{trip.estimatedDistanceKm} (Demo)</span>
                      </div>

                      <div className={styles.tripActions}>
                        <PrimaryButton
                          href={APP_ROUTES.driver.tripReady(trip.id)}
                          variant="driver"
                          size="md"
                        >
                          <Navigation size={15} aria-hidden="true" />
                          <span>Trip Ready</span>
                        </PrimaryButton>
                        <SecondaryButton
                          href={APP_ROUTES.driver.tripDetails(trip.id)}
                          size="md"
                        >
                          View Details
                        </SecondaryButton>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {activeTab === 'requests' ? (
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Passenger Ride Requests</h2>
              <p className={styles.sectionSub}>
                {pendingRequestsCount} incoming request(s) ready for review.
              </p>
              <div className={styles.emptyTrips}>
                <span className={styles.emptyIcon} aria-hidden="true">
                  <FileText size={22} />
                </span>
                <p className={styles.emptyText}>
                  Open the full Passenger Requests feed to inspect routes,
                  contact students, and accept or decline rides.
                </p>
                <PrimaryButton
                  href={APP_ROUTES.driver.requests}
                  variant="driver"
                  size="md"
                >
                  Open Passenger Requests
                </PrimaryButton>
              </div>
            </section>
          ) : null}

          {activeTab === 'profile' ? (
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Driver Profile &amp; Status</h2>
              <div className={styles.profileGrid}>
                <div className={styles.profileTile}>
                  <UserCheck size={18} color="#0b46f6" aria-hidden="true" />
                  <div>
                    <p className={styles.tileLabel}>Driver Name</p>
                    <p className={styles.tileValue}>{driverName}</p>
                  </div>
                </div>
                <div className={styles.profileTile}>
                  {isAgency ? (
                    <Building2 size={18} color="#0b46f6" aria-hidden="true" />
                  ) : (
                    <Wallet size={18} color="#0b46f6" aria-hidden="true" />
                  )}
                  <div>
                    <p className={styles.tileLabel}>Operating Category</p>
                    <p className={styles.tileValue}>
                      {isAgency
                        ? `Agency (${data.agencySelection?.agencyName ?? 'Approved'})`
                        : 'Individual Driver'}
                    </p>
                  </div>
                </div>
                <div className={styles.profileTile}>
                  <ClipboardCheck size={18} color="#0b46f6" aria-hidden="true" />
                  <div>
                    <p className={styles.tileLabel}>Verification</p>
                    <p className={styles.tileValue}>{data.applicationStatus}</p>
                  </div>
                </div>
              </div>
              <div className={styles.profileFooter}>
                <Link href={APP_ROUTES.driver.status} className={styles.textLink}>
                  <span>View Application Status</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </section>
          ) : null}
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}
