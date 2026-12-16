'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Send } from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  canAccessDriverDashboard,
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import statusStyles from '@/features/driver-onboarding/screens/StatusScreens.module.css';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { NavigationControls } from '@/features/trips/components/NavigationControls';
import { RouteMapPreview } from '@/features/trips/components/RouteMapPreview';
import { TripSummaryCard } from '@/features/trips/components/TripSummaryCard';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import styles from './TripScreens.module.css';

export interface TripReadyScreenProps {
  tripId: string;
}

export function TripReadyScreen({ tripId }: TripReadyScreenProps) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'DRIVER_CONDUCTOR',
    requireApprovedDriver: true,
  });
  const { data: driverData } = useDriverOnboarding();
  const { getTripById, hydrated, updateTripStatus } = useTripCreation();
  const [startingNav, setStartingNav] = useState(false);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Trip Ready" />;
  }

  if (!canAccessDriverDashboard(driverData)) {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={statusStyles.heroBanner}>
          <span className={statusStyles.badgePending}>ACCESS LOCKED</span>
          <h1 className={statusStyles.heading}>Complete Driver Readiness First</h1>
          <PrimaryButton
            href={getDriverResumeDestination(driverData)}
            variant="driver"
            size="lg"
          >
            Continue Setup
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  if (!hydrated) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <LoadingState label="Loading trip details..." />
          </div>
        </main>
      </DriverAppShell>
    );
  }

  const trip = getTripById(tripId);
  if (!trip) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.emptyBox}>
              <h1 className={styles.heading}>Trip not found</h1>
              <p className={styles.subtitle}>
                We could not find mock trip <code>{tripId}</code> in this session.
              </p>
              <div className={styles.rowActions}>
                <PrimaryButton
                  href={APP_ROUTES.driver.tripsCreate}
                  variant="driver"
                  size="md"
                >
                  Create New Trip
                </PrimaryButton>
                <SecondaryButton
                  href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
                  size="md"
                >
                  Back to Trips
                </SecondaryButton>
              </div>
            </div>
          </div>
        </main>
      </DriverAppShell>
    );
  }

  const handleStartNavigation = async () => {
    setStartingNav(true);
    await updateTripStatus(trip.id, 'NAVIGATION_STARTED');
    router.push(APP_ROUTES.driver.tripNavigate(trip.id));
  };

  return (
    <DriverAppShell
      activeTab="trips"
      driverTypeBadge={
        driverData.driverType === 'AGENCY'
          ? 'Agency Driver'
          : 'Individual Driver'
      }
    >
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.pageHeader}>
            <button
              type="button"
              onClick={() => router.push(APP_ROUTES.driver.tripsCreate)}
              className={styles.backBtn}
              aria-label="Back to Create Trip"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Trip Ready</h1>
              <p className={styles.subtitle}>Navigation is available</p>
            </div>

            <span className={styles.tripIdBadge}>{trip.id}</span>
          </header>

          {/* Scenic Hero Section */}
          <section className={styles.readyHero}>
            <div className={styles.readyCallout}>
              <span className={styles.readyIconCircle} aria-hidden="true">
                <Send size={22} />
              </span>
              <div>
                <h2 className={styles.readyTitle}>Trip is ready!</h2>
                <p className={styles.readySub}>
                  Tap below to start navigation to the pickup location.
                </p>
              </div>
            </div>

            <div className={styles.readyBusWrap}>
              <Image
                src="/images/driver/trip-ready-bus.png"
                alt="ISHAARA blue shuttle bus"
                width={380}
                height={330}
                priority
                className={styles.readyBusImg}
              />
            </div>
          </section>

          <TripSummaryCard trip={trip} />

          <RouteMapPreview
            pickupLabel={trip.pickup.name}
            dropLabel={trip.drop.name}
            originCoordinates={trip.pickup.coordinates ?? null}
            destinationCoordinates={trip.drop.coordinates ?? null}
          />

          <NavigationControls
            onStartNavigation={handleStartNavigation}
            viewDetailsHref={APP_ROUTES.driver.tripDetails(trip.id)}
            starting={startingNav}
          />
        </div>
      </main>
    </DriverAppShell>
  );
}

