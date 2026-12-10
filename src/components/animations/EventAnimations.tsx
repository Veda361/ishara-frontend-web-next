'use client';

import {
  Bus,
  Check,
  Clock,
  Star,
} from 'lucide-react';
import type { AnimationEventPayload } from './animation-types';
import {
  CountingAmount,
  FailureCrossVector,
  RouteJourneyVector,
  ShieldSuccessVector,
  SosEmergencyVector,
  useChoreographedSequence,
} from './AnimationPrimitives';
import styles from './AnimationPrimitives.module.css';

interface BaseEventProps {
  event: AnimationEventPayload;
  onClose: () => void;
}

function ActionButtons({
  event,
  onClose,
  primaryDanger = false,
}: {
  event: AnimationEventPayload;
  onClose: () => void;
  primaryDanger?: boolean;
}) {
  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginTop: '6px',
      }}
    >
      <button
        type="button"
        onClick={() => {
          onClose();
          event.onPrimaryAction?.();
        }}
        style={{
          width: '100%',
          minHeight: '48px',
          borderRadius: '14px',
          border: 0,
          background: primaryDanger
            ? '#ef3548'
            : 'linear-gradient(135deg, #4035f5 0%, #3025d9 100%)',
          color: '#ffffff',
          fontSize: '0.95rem',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {event.primaryActionLabel ?? 'Continue'}
      </button>

      {event.secondaryActionLabel ? (
        <button
          type="button"
          onClick={() => {
            onClose();
            event.onSecondaryAction?.();
          }}
          style={{
            width: '100%',
            minHeight: '44px',
            borderRadius: '14px',
            border: '1.5px solid #d5d9f2',
            backgroundColor: '#ffffff',
            color: '#3025d9',
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {event.secondaryActionLabel}
        </button>
      ) : null}
    </div>
  );
}

function DetailList({
  event,
  visible,
}: {
  event: AnimationEventPayload;
  visible: boolean;
}) {
  if (!event.details?.length) return null;
  return (
    <div
      className={`${styles.textRevealBlock} ${visible ? styles.textRevealBlockVisible : ''}`}
      style={{
        backgroundColor: '#f7f8ff',
        border: '1px solid #e6e8f6',
        borderRadius: '16px',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        textAlign: 'left',
      }}
    >
      {event.details.map((row) => (
        <div
          key={row.label}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            fontSize: '0.84375rem',
          }}
        >
          <span style={{ color: '#777b9b', fontWeight: 600 }}>{row.label}</span>
          <strong style={{ color: '#11152f' }}>{row.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function ProcessingAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('neutral');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <ShieldSuccessVector
        stage={stage}
        tone="violet"
        withShieldShape={false}
        withConfetti={false}
      />
      <div
        className={`${styles.textRevealBlock} ${
          stage !== 'CLOSED' ? styles.textRevealBlockVisible : ''
        }`}
      >
        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function SuccessAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('success');
  const revealed = stage === 'CONTENT_REVEAL';
  const isNeutralTone = event.type === 'RIDE_REQUEST_SENT';

  return (
    <div className={styles.overlayCard}>
      <ShieldSuccessVector
        stage={stage}
        tone={isNeutralTone ? 'violet' : 'green'}
        withShieldShape={false}
        withConfetti={!isNeutralTone}
      />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function ShieldSuccessAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('success');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <ShieldSuccessVector
        stage={stage}
        tone="green"
        withShieldShape
        withConfetti
      />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function PaymentSuccessAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('success');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <ShieldSuccessVector
        stage={stage}
        tone="green"
        withShieldShape
        withConfetti
      />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        {typeof event.amountInr === 'number' ? (
          <p
            style={{
              margin: '0 0 6px',
              fontSize: '2.125rem',
              fontWeight: 800,
              color: '#16a765',
              letterSpacing: '-0.02em',
            }}
          >
            <CountingAmount targetInr={event.amountInr} active={revealed} />
          </p>
        ) : null}
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function RideAcceptedAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('success');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <ShieldSuccessVector
        stage={stage}
        tone="green"
        withShieldShape
        withConfetti
      />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: '999px',
            backgroundColor: '#e7f8ef',
            color: '#16a765',
            fontSize: '0.78rem',
            fontWeight: 800,
            marginBottom: '8px',
          }}
        >
          <Bus size={14} aria-hidden="true" />
          <span>{event.serviceName ?? 'Campus Shuttle'}</span>
        </span>
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
        {event.driverName ? (
          <p style={{ margin: '8px 0 0', fontSize: '0.875rem', fontWeight: 700, color: '#11152f' }}>
            {event.driverName}
            {typeof event.driverRating === 'number' ? (
              <span style={{ marginLeft: '6px', color: '#777b9b', fontWeight: 600 }}>
                •{' '}
                <Star
                  size={13}
                  fill="#f59e0b"
                  color="#f59e0b"
                  style={{ verticalAlign: 'middle' }}
                />{' '}
                {event.driverRating.toFixed(1)}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function FailureAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('failure');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <FailureCrossVector stage={stage} />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#ef3548' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} primaryDanger />
    </div>
  );
}

export function RideRejectedAnimation({ event, onClose }: BaseEventProps) {
  return <FailureAnimation event={event} onClose={onClose} />;
}

export function TripStartedAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('neutral');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <RouteJourneyVector stage={stage} completed={false} />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 11px',
            borderRadius: '999px',
            backgroundColor: '#eef0ff',
            color: '#4035f5',
            fontSize: '0.78rem',
            fontWeight: 800,
            marginBottom: '6px',
          }}
        >
          Journey Active
        </span>
        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function TripCompletedAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('success');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard}>
      <RouteJourneyVector stage={stage} completed />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 11px',
            borderRadius: '999px',
            backgroundColor: '#e7f8ef',
            color: '#16a765',
            fontSize: '0.78rem',
            fontWeight: 800,
            marginBottom: '6px',
          }}
        >
          <Check size={13} aria-hidden="true" />
          Journey Complete
        </span>
        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#11152f' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#777b9b' }}>
          {event.subtitle}
        </p>
      </div>
      <DetailList event={event} visible={revealed} />
      <ActionButtons event={event} onClose={onClose} />
    </div>
  );
}

export function SOSActivatedAnimation({ event, onClose }: BaseEventProps) {
  const stage = useChoreographedSequence('emergency');
  const revealed = stage === 'CONTENT_REVEAL';

  return (
    <div className={styles.overlayCard} style={{ borderColor: '#fecdd3' }}>
      <SosEmergencyVector stage={stage} />
      <div
        className={`${styles.textRevealBlock} ${
          revealed ? styles.textRevealBlockVisible : ''
        }`}
      >
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#ef3548' }}>
          {event.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#5d6480' }}>
          {event.subtitle}
        </p>
      </div>

      {event.timelineSteps?.length ? (
        <div
          className={`${styles.textRevealBlock} ${revealed ? styles.textRevealBlockVisible : ''}`}
          style={{
            width: '100%',
            backgroundColor: '#fff5f6',
            border: '1px solid #fecdd3',
            borderRadius: '16px',
            padding: '12px 14px',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {event.timelineSteps.map((step) => (
            <div
              key={step.title}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.84375rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#11152f' }}>
                {step.done ? (
                  <Check size={15} color="#16a765" aria-hidden="true" />
                ) : (
                  <Clock size={15} color="#ef3548" aria-hidden="true" />
                )}
                <span>{step.title}</span>
              </span>
              <span style={{ fontSize: '0.75rem', color: '#777b9b' }}>
                {step.timestampLabel}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <ActionButtons event={event} onClose={onClose} primaryDanger />
    </div>
  );
}

export function SOSResolvedAnimation({ event, onClose }: BaseEventProps) {
  return <ShieldSuccessAnimation event={event} onClose={onClose} />;
}

