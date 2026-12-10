import { Clock, Route, Users } from 'lucide-react';
import {
  PASSENGER_CATEGORY_LABELS,
  ROUTE_PREFERENCE_LABELS,
} from '@/features/trips/constants';
import { formatTime24To12 } from '@/features/trips/schemas/tripSchemas';
import type { Trip } from '@/features/trips/types';
import styles from './TripSummaryCard.module.css';

export interface TripSummaryCardProps {
  trip: Trip;
}

export function TripSummaryCard({ trip }: TripSummaryCardProps) {
  return (
    <section className={styles.card} aria-label="Trip summary">
      <div className={styles.stopsBlock}>
        <div className={styles.stopRow}>
          <div className={styles.rail}>
            <span className={styles.pickupDot} aria-hidden="true" />
            <span className={styles.connector} aria-hidden="true" />
          </div>
          <div className={styles.stopInfo}>
            <p className={styles.stopName}>{trip.pickup.name}</p>
            <p className={styles.stopAddress}>{trip.pickup.address}</p>
          </div>
          <span className={styles.pickupPill}>Pickup</span>
        </div>

        <div className={styles.stopRow}>
          <div className={styles.rail}>
            <span className={styles.dropDot} aria-hidden="true" />
          </div>
          <div className={styles.stopInfo}>
            <p className={styles.stopName}>{trip.drop.name}</p>
            <p className={styles.stopAddress}>{trip.drop.address}</p>
          </div>
          <span className={styles.dropPill}>Drop</span>
        </div>
      </div>

      <div className={styles.metaGrid}>
        <div className={styles.metaCell}>
          <span className={styles.metaIcon} aria-hidden="true">
            <Clock size={16} />
          </span>
          <div>
            <p className={styles.metaLabel}>Departure</p>
            <p className={styles.metaValue}>
              {formatTime24To12(trip.departureTime)}
            </p>
          </div>
        </div>

        <div className={styles.metaCell}>
          <span className={styles.metaIcon} aria-hidden="true">
            <Users size={16} />
          </span>
          <div>
            <p className={styles.metaLabel}>Passengers</p>
            <p className={styles.metaValue}>
              {PASSENGER_CATEGORY_LABELS[trip.passengerCategory]}
            </p>
          </div>
        </div>

        <div className={styles.metaCell}>
          <span className={styles.metaIcon} aria-hidden="true">
            <Route size={16} />
          </span>
          <div>
            <p className={styles.metaLabel}>Distance (Demo)</p>
            <p className={styles.metaValue}>{trip.estimatedDistanceKm}</p>
          </div>
        </div>
      </div>

      <p className={styles.routeNote}>
        Route preference: {ROUTE_PREFERENCE_LABELS[trip.routePreference]} · Demo
        estimates only
      </p>
    </section>
  );
}

