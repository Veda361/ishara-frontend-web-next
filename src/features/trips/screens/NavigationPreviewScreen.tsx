'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronLeft,
  Flag,
  MapPin,
  Navigation,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { RouteMapPreview } from '@/features/trips/components/RouteMapPreview';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import styles from './TripScreens.module.css';

export interface NavigationPreviewScreenProps {
  tripId: string;
}

/**
 * Isolated frontend-only navigation preview screen.
 * Designed so a real turn-by-turn SDK can replace this preview in a later phase.
 */
export function NavigationPreviewScreen({
  tripId,
}: NavigationPreviewScreenProps) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { getTripById } = useTripCreation();
  const [approachingPickup, setApproachingPickup] = useState(false);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Navigation Preview" />;
  }

  const trip = getTripById(tripId);
  if (!trip) {
    return (
      <DriverAppShell activeTab="trips">
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.emptyBox}>
              <h1 className={styles.heading}>Navigation preview unavailable</h1>
              <p className={styles.subtitle}>
                Mock trip <code>{tripId}</code> could not be found.
              </p>
              <PrimaryButton
                href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
                variant="driver"
                size="md"
              >
                Back to Trips
              </PrimaryButton>
            </div>
          </div>
        </main>
      </DriverAppShell>
    );
  }

  const remainingDistance = approachingPickup ? '0.9 km (Demo)' : '2.4 km (Demo)';

  return (
    <DriverAppShell activeTab="trips">
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.pageHeader}>
            <button
              type="button"
              onClick={() => router.push(APP_ROUTES.driver.tripReady(trip.id))}
              className={styles.backBtn}
              aria-label="Back to Trip Ready"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Navigation to Pickup</h1>
              <p className={styles.subtitle}>Frontend Preview · Demo Telemetry</p>
            </div>

            <span className={styles.tripIdBadge}>{trip.id}</span>
          </header>

          <div className={styles.navBanner}>
            <span className={styles.navIconCircle} aria-hidden="true">
              <Navigation size={20} />
            </span>
            <div className={styles.navCopy}>
              <p className={styles.navLabel}>Heading toward pickup</p>
              <p className={styles.navTarget}>{trip.pickup.name}</p>
              <p className={styles.navAddr}>{trip.pickup.address}</p>
            </div>
            <div className={styles.distBadge}>
              <span className={styles.distLabel}>Remaining</span>
              <span className={styles.distValue}>{remainingDistance}</span>
            </div>
          </div>

          <RouteMapPreview
            pickupLabel={trip.pickup.name}
            dropLabel={trip.drop.name}
            vehicleProgress={approachingPickup ? 'APPROACHING_PICKUP' : 'MIDWAY'}
          />

          <section className={styles.overviewBox} aria-label="Route overview">
            <h2 className={styles.overviewTitle}>Route Overview (Demo)</h2>
            <ol className={styles.overviewSteps}>
              <li>
                <MapPin size={15} color="#0b46f6" aria-hidden="true" />
                <span>
                  Simulated current position:{' '}
                  {approachingPickup
                    ? 'Approaching pickup junction'
                    : 'Campus Transit Corridor'}
                </span>
              </li>
              <li>
                <Flag size={15} color="#16a34a" aria-hidden="true" />
                <span>
                  Pickup stop: {trip.pickup.name} ({trip.pickup.address})
                </span>
              </li>
            </ol>
            <SecondaryButton
              size="md"
              onClick={() => setApproachingPickup((prev) => !prev)}
            >
              {approachingPickup
                ? 'Reset Simulated Vehicle Position'
                : 'Simulate Approaching Pickup'}
            </SecondaryButton>
          </section>

          <div className={styles.rowActions}>
            <PrimaryButton
              href={APP_ROUTES.driver.tripReady(trip.id)}
              variant="driver"
              size="lg"
              fullWidth
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Back to Trip Ready</span>
            </PrimaryButton>

            <SecondaryButton
              href={APP_ROUTES.driver.tripDetails(trip.id)}
              size="lg"
              fullWidth
            >
              View Trip Details
            </SecondaryButton>
          </div>
        </div>
      </main>
    </DriverAppShell>
  );
}

