'use client';

import { Clock, Pencil, Route, Users } from 'lucide-react';
import {
  PASSENGER_CATEGORY_LABELS,
  ROUTE_PREFERENCE_LABELS,
} from '@/features/trips/constants';
import { formatTime24To12 } from '@/features/trips/schemas/tripSchemas';
import type {
  TripConfirmationState,
  TripDraftInput,
} from '@/features/trips/types';
import styles from './DetectedTripDetails.module.css';

export interface DetectedTripDetailsProps {
  draft: TripDraftInput;
  confirmationState: TripConfirmationState;
  onEdit: () => void;
}

export function DetectedTripDetails({
  draft,
  confirmationState,
  onEdit,
}: DetectedTripDetailsProps) {
  if (confirmationState === 'NONE') return null;

  const isConfirmed = confirmationState === 'CONFIRMED';

  return (
    <section
      className={styles.card}
      aria-label="Trip details summary"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>
            {isConfirmed
              ? 'Trip Details (Confirmed)'
              : 'Trip Details (Detected)'}
          </h2>
          <span
            className={isConfirmed ? styles.badgeConfirmed : styles.badgeDetected}
          >
            {isConfirmed ? 'Edited / Confirmed' : 'Unconfirmed Draft'}
          </span>
        </div>

        <button type="button" onClick={onEdit} className={styles.editBtn}>
          <Pencil size={14} aria-hidden="true" />
          <span>Edit</span>
        </button>
      </div>

      <div className={styles.stopsBlock}>
        <div className={styles.stopRow}>
          <div className={styles.rail}>
            <span className={styles.pickupDot} aria-hidden="true" />
            <span className={styles.connector} aria-hidden="true" />
          </div>
          <div className={styles.stopInfo}>
            <p className={styles.stopName}>{draft.pickup.name}</p>
            <p className={styles.stopAddress}>{draft.pickup.address}</p>
          </div>
          <span className={styles.pickupPill}>Pickup</span>
        </div>

        <div className={styles.stopRow}>
          <div className={styles.rail}>
            <span className={styles.dropDot} aria-hidden="true" />
          </div>
          <div className={styles.stopInfo}>
            <p className={styles.stopName}>{draft.drop.name}</p>
            <p className={styles.stopAddress}>{draft.drop.address}</p>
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
            <p className={styles.metaLabel}>Departure Time</p>
            <p className={styles.metaValue}>
              {formatTime24To12(draft.departureTime)}
            </p>
          </div>
        </div>

        <div className={styles.metaCell}>
          <span className={styles.metaIcon} aria-hidden="true">
            <Users size={16} />
          </span>
          <div>
            <p className={styles.metaLabel}>Target Passengers</p>
            <p className={styles.metaValue}>
              {PASSENGER_CATEGORY_LABELS[draft.passengerCategory]}
            </p>
          </div>
        </div>

        <div className={styles.metaCell}>
          <span className={styles.metaIcon} aria-hidden="true">
            <Route size={16} />
          </span>
          <div>
            <p className={styles.metaLabel}>Route</p>
            <p className={styles.metaValue}>
              {ROUTE_PREFERENCE_LABELS[draft.routePreference]}
            </p>
          </div>
        </div>
      </div>

      {draft.instructions ? (
        <p className={styles.instructions}>
          <strong>Notes:</strong> {draft.instructions}
        </p>
      ) : null}

      <p className={styles.demoNote}>
        Demo locations &amp; route preview — verify pickup/drop details before
        creating trip.
      </p>
    </section>
  );
}

