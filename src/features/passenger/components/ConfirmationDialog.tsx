'use client';

import { X } from 'lucide-react';
import commonStyles from './PassengerCommon.module.css';
import animStyles from '@/components/animations/AnimationPrimitives.module.css';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        backgroundColor: 'rgba(17, 21, 47, 0.54)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className={`${commonStyles.card} ${animStyles.dialogEnter}`}
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2
              id="confirm-dialog-title"
              style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800, color: '#11152f' }}
            >
              {title}
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: '0.875rem', color: '#777b9b', lineHeight: 1.5 }}>
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '999px',
              border: '1px solid #e2e5f3',
              backgroundColor: '#f7f8ff',
              color: '#11152f',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '10px',
            marginTop: '4px',
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={commonStyles.outlineCta}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={
              tone === 'danger'
                ? commonStyles.dangerOutlineCta
                : commonStyles.primaryCta
            }
            style={
              tone === 'danger'
                ? {
                    backgroundColor: '#ef3548',
                    borderColor: '#ef3548',
                    color: '#ffffff',
                  }
                : undefined
            }
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

