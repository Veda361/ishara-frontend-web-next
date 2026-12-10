'use client';

import { Bus, Leaf, MapPin, Route, Sun } from 'lucide-react';
import type { TransitAgency } from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './AgencyCard.module.css';

export interface AgencyCardProps {
  agency: TransitAgency;
  selected?: boolean;
  selectable?: boolean;
  onSelect?: (agency: TransitAgency) => void;
}

function renderAgencyIcon(kind: TransitAgency['iconKind']) {
  if (kind === 'leaf') return <Leaf size={22} aria-hidden="true" />;
  if (kind === 'sun') return <Sun size={22} aria-hidden="true" />;
  return <Bus size={22} aria-hidden="true" />;
}

export function AgencyCard({
  agency,
  selected = false,
  selectable = true,
  onSelect,
}: AgencyCardProps) {
  const content = (
    <>
      <span
        className={cn(styles.logoCircle, styles[agency.accentColor])}
        aria-hidden="true"
      >
        {renderAgencyIcon(agency.iconKind)}
      </span>

      <div className={styles.info}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{agency.name}</span>
          {agency.isDemoFixture ? (
            <span className={styles.demoTag}>Demo fixture</span>
          ) : null}
        </div>

        <span className={styles.location}>
          <MapPin size={13} aria-hidden="true" />
          <span>{agency.location}</span>
        </span>

        <div className={styles.badges}>
          {agency.fleetCountLabel ? (
            <span className={styles.metaPill}>
              <Bus size={12} aria-hidden="true" />
              <span>{agency.fleetCountLabel}</span>
            </span>
          ) : null}
          {agency.routesCountLabel ? (
            <span className={styles.metaPill}>
              <Route size={12} aria-hidden="true" />
              <span>{agency.routesCountLabel}</span>
            </span>
          ) : null}
        </div>
      </div>

      {selectable ? (
        <span
          className={cn(styles.radioOuter, selected && styles.radioSelected)}
          aria-hidden="true"
        >
          {selected ? <span className={styles.radioDot} /> : null}
        </span>
      ) : null}
    </>
  );

  if (!selectable) {
    return <div className={styles.cardStatic}>{content}</div>;
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect?.(agency)}
      className={cn(styles.card, selected && styles.selected)}
    >
      {content}
    </button>
  );
}

