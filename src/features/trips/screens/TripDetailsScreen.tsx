'use client';

import { useRouter } from 'next/navigation';
import {
  Building2,
  Bus,
  Calendar,
  ChevronLeft,
  Clock,
  FileText,
  Navigation,
  Route,
  User,
  Users,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import {
  PASSENGER_CATEGORY_LABELS,
  ROUTE_PREFERENCE_LABELS,
} from '@/features/trips/constants';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { formatTime24To12 } from '@/features/trips/schemas/tripSchemas';
import styles from './TripScreens.module.css';

export interface TripDetailsScreenProps {
  tripId: string;
}

export function TripDetailsScreen({ tripId }: TripDetailsScreenProps) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { getTripById } = useTripCreation();

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Trip Details" />;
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

  const detailRows = [
    { icon: FileText, label: 'Trip ID', value: trip.id },
    { icon: Navigation, label: 'Trip Status', value: trip.status },
    {
      icon: Calendar,
      label: 'Departure Date',
      value: trip.departureDate,
    },
    {
      icon: Clock,
      label: 'Departure Time',
      value: formatTime24To12(trip.departureTime),
    },
    {
      icon: Users,
      label: 'Target Passengers',
      value: PASSENGER_CATEGORY_LABELS[trip.passengerCategory],
    },
    {
      icon: Route,
      label: 'Route Preference',
      value: ROUTE_PREFERENCE_LABELS[trip.routePreference],
    },
    {
      icon: Route,
      label: 'Distance (Demo)',
      value: trip.estimatedDistanceKm,
    },
    {
      icon: User,
      label: 'Driver',
      value: `${trip.driverName} (${trip.driverType === 'AGENCY' ? 'Agency Driver' : 'Individual Driver'})`,
    },
    ...(trip.agencyName
      ? [{ icon: Building2, label: 'Agency', value: trip.agencyName }]
      : []),
    {
      icon: Bus,
      label: 'Vehicle',
      value: trip.vehicleLabel,
    },
  ];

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
              <h1 className={styles.heading}>Trip Details</h1>
              <p className={styles.subtitle}>Mock Trip Summary</p>
            </div>

            <span className={styles.tripIdBadge}>{trip.id}</span>
          </header>

          <section className={styles.overviewBox}>
            <div className={styles.routePair}>
              <div>
                <p className={styles.detailLabel}>Pickup</p>
                <p className={styles.detailValue}>{trip.pickup.name}</p>
                <p className={styles.subtitle}>{trip.pickup.address}</p>
              </div>
              <div>
                <p className={styles.detailLabel}>Drop</p>
                <p className={styles.detailValue}>{trip.drop.name}</p>
                <p className={styles.subtitle}>{trip.drop.address}</p>
              </div>
            </div>
          </section>

          <section className={styles.detailsGrid}>
            {detailRows.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className={styles.detailTile}>
                  <span className={styles.detailIcon} aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <div>
                    <p className={styles.detailLabel}>{row.label}</p>
                    <p className={styles.detailValue}>{row.value}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {trip.instructions ? (
            <div className={styles.overviewBox}>
              <p className={styles.detailLabel}>Additional Instructions</p>
              <p className={styles.detailValue}>{trip.instructions}</p>
            </div>
          ) : null}

          <div className={styles.rowActions}>
            <PrimaryButton
              href={APP_ROUTES.driver.tripReady(trip.id)}
              variant="driver"
              size="lg"
              fullWidth
            >
              Back to Trip Ready
            </PrimaryButton>
            <SecondaryButton
              href={`${APP_ROUTES.driver.dashboard}?tab=trips`}
              size="lg"
              fullWidth
            >
              All Driver Trips
            </SecondaryButton>
          </div>
        </div>
      </main>
    </DriverAppShell>
  );
}

