'use client';

import { CalendarCheck2, Send } from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import styles from './NavigationControls.module.css';

export interface NavigationControlsProps {
  onStartNavigation: () => void;
  viewDetailsHref: string;
  starting?: boolean;
}

export function NavigationControls({
  onStartNavigation,
  viewDetailsHref,
  starting = false,
}: NavigationControlsProps) {
  return (
    <div className={styles.stack}>
      <button
        type="button"
        disabled={starting}
        onClick={onStartNavigation}
        className={styles.startBtn}
      >
        <Send size={20} aria-hidden="true" />
        <span className={styles.startTextGroup}>
          <span className={styles.startTitle}>
            {starting ? 'Opening Navigation Preview...' : 'Start Navigation'}
          </span>
          <span className={styles.startSub}>
            Get directions to pickup location
          </span>
        </span>
      </button>

      <PrimaryButton
        href={viewDetailsHref}
        variant="secondary"
        size="lg"
        fullWidth
        className={styles.detailsBtn}
      >
        <CalendarCheck2 size={18} aria-hidden="true" />
        <span>View Trip Details</span>
      </PrimaryButton>
    </div>
  );
}

