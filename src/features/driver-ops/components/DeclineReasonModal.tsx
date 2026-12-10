'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import styles from './DriverOpsCommon.module.css';

const PRESET_REASONS = [
  'Shuttle seat capacity is full',
  'Detour outside current timing',
  'Ending current shift soon',
  'Vehicle schedule conflict',
];

interface DeclineReasonModalProps {
  passengerName: string;
  submitting?: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function DeclineReasonModal({
  passengerName,
  submitting = false,
  onConfirm,
  onCancel,
}: DeclineReasonModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>(
    PRESET_REASONS[0] ?? '',
  );
  const [customNote, setCustomNote] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const reason = customNote.trim() || selectedPreset;
    onConfirm(reason);
  };

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="decline-modal-title"
    >
      <form className={styles.modalCard} onSubmit={handleSubmit}>
        <div className={styles.modalHeader}>
          <div>
            <h2 id="decline-modal-title" className={styles.modalTitle}>
              Decline Ride Request?
            </h2>
            <p className={styles.modalSub}>
              Optionally share why you cannot take {passengerName}&apos;s request.
              It will be moved out of active pending requests.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onCancel}
            aria-label="Close decline confirmation"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.presetChips}>
          {PRESET_REASONS.map((reason) => {
            const active = selectedPreset === reason && !customNote.trim();
            return (
              <button
                key={reason}
                type="button"
                className={`${styles.presetChip} ${active ? styles.presetChipActive : ''}`}
                onClick={() => {
                  setSelectedPreset(reason);
                  setCustomNote('');
                }}
              >
                {reason}
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="decline-custom-reason"
            style={{
              display: 'block',
              fontSize: '0.8125rem',
              fontWeight: 700,
              marginBottom: '6px',
              color: 'var(--color-ink-secondary)',
            }}
          >
            Additional reason (optional)
          </label>
          <textarea
            id="decline-custom-reason"
            className={styles.textarea}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="Write a brief note..."
          />
        </div>

        <div className={styles.modalActions}>
          <SecondaryButton type="button" onClick={onCancel} disabled={submitting}>
            Keep Request
          </SecondaryButton>
          <button
            type="submit"
            className={styles.dangerSolidBtn}
            disabled={submitting}
          >
            {submitting ? 'Declining...' : 'Confirm Decline'}
          </button>
        </div>
      </form>
    </div>
  );
}

