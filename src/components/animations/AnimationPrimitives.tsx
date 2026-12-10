'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ANIMATION_TIMINGS,
  prefersReducedMotion,
  triggerHapticFeedback,
} from './animation-config';
import type { AnimationSequenceStage, AnimationToastItem } from './animation-types';
import styles from './AnimationPrimitives.module.css';

const CONFETTI_OFFSETS = [
  { tx: '-54px', ty: '-44px', color: '#16a765' },
  { tx: '56px', ty: '-42px', color: '#f59e0b' },
  { tx: '-64px', ty: '8px', color: '#4035f5' },
  { tx: '64px', ty: '10px', color: '#ec4899' },
  { tx: '-42px', ty: '-60px', color: '#22c55e' },
  { tx: '44px', ty: '-58px', color: '#3b82f6' },
  { tx: '-52px', ty: '48px', color: '#16a765' },
  { tx: '52px', ty: '46px', color: '#f59e0b' },
];

export function useChoreographedSequence(
  kind: 'success' | 'failure' | 'emergency' | 'neutral',
) {
  const [stage, setStage] = useState<AnimationSequenceStage>(() =>
    prefersReducedMotion() ? 'CONTENT_REVEAL' : 'CLOSED',
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStage('CONTENT_REVEAL');
      return;
    }

    const timers: number[] = [];
    timers.push(
      window.setTimeout(
        () => setStage('LIGHT_EMERGE'),
        ANIMATION_TIMINGS.lightEmergeAtMs,
      ),
    );
    timers.push(
      window.setTimeout(
        () => setStage('RING_GLOW'),
        ANIMATION_TIMINGS.ringGlowAtMs,
      ),
    );
    timers.push(
      window.setTimeout(
        () => setStage('SHIELD_APPEAR'),
        ANIMATION_TIMINGS.shieldAppearAtMs,
      ),
    );
    timers.push(
      window.setTimeout(() => {
        setStage('STROKE_DRAW');
        triggerHapticFeedback(
          kind === 'success'
            ? 'success'
            : kind === 'failure'
              ? 'error'
              : kind === 'emergency'
                ? 'emergency'
                : 'tap',
        );
      }, ANIMATION_TIMINGS.strokeDrawAtMs),
    );

    if (kind === 'success') {
      timers.push(
        window.setTimeout(
          () => setStage('CELEBRATION'),
          ANIMATION_TIMINGS.celebrationAtMs,
        ),
      );
    }

    timers.push(
      window.setTimeout(
        () => setStage('CONTENT_REVEAL'),
        ANIMATION_TIMINGS.contentRevealAtMs,
      ),
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [kind]);

  return stage;
}

function stageRank(stage: AnimationSequenceStage): number {
  const order: Record<AnimationSequenceStage, number> = {
    CLOSED: 0,
    LIGHT_EMERGE: 1,
    RING_GLOW: 2,
    SHIELD_APPEAR: 3,
    STROKE_DRAW: 4,
    CELEBRATION: 5,
    CONTENT_REVEAL: 6,
  };
  return order[stage];
}

export function ShieldSuccessVector({
  stage,
  tone = 'green',
  withShieldShape = true,
  withConfetti = true,
}: {
  stage: AnimationSequenceStage;
  tone?: 'green' | 'violet';
  withShieldShape?: boolean;
  withConfetti?: boolean;
}) {
  const rank = stageRank(stage);
  const fill = tone === 'green' ? '#16a765' : '#4035f5';

  return (
    <div className={styles.stageHero} aria-hidden="true">
      <span
        className={`${styles.centerLight} ${
          tone === 'green' ? styles.centerLightGreen : styles.centerLightViolet
        } ${rank >= 1 ? styles.centerLightVisible : ''}`}
      />
      <span
        className={`${styles.glowRingOuter} ${
          tone === 'green' ? styles.ringGreen : styles.ringViolet
        } ${rank >= 2 ? styles.glowRingVisible : ''}`}
      />
      <span
        className={`${styles.glowRingInner} ${
          tone === 'green' ? styles.ringGreen : styles.ringViolet
        } ${rank >= 2 ? styles.glowRingVisible : ''}`}
      />

      {withConfetti && tone === 'green' ? (
        <div className={styles.confettiLayer}>
          {CONFETTI_OFFSETS.map((dot, idx) => (
            <span
              key={idx}
              className={`${styles.confettiDot} ${rank >= 5 ? styles.confettiDotBurst : ''}`}
              style={{
                left: '50%',
                top: '50%',
                backgroundColor: dot.color,
                transform:
                  rank >= 5
                    ? `translate(${dot.tx}, ${dot.ty}) scale(1)`
                    : 'translate(0, 0) scale(0.3)',
              }}
            />
          ))}
        </div>
      ) : null}

      <div
        className={`${styles.emblemScale} ${rank >= 3 ? styles.emblemScaleVisible : ''}`}
      >
        <svg width="78" height="78" viewBox="0 0 64 64">
          {withShieldShape ? (
            <path
              d="M32 6 L54 14 V31 C54 44.5 44.6 54.4 32 58.5 C19.4 54.4 10 44.5 10 31 V14 Z"
              fill={fill}
            />
          ) : (
            <circle cx="32" cy="32" r="26" fill={fill} />
          )}
          <path
            d="M21 33 L28.5 40.5 L43.5 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`${styles.svgStrokePath} ${rank >= 4 ? styles.svgStrokePathDrawn : ''}`}
          />
        </svg>
      </div>
    </div>
  );
}

export function FailureCrossVector({
  stage,
}: {
  stage: AnimationSequenceStage;
}) {
  const rank = stageRank(stage);

  return (
    <div className={styles.stageHero} aria-hidden="true">
      <span
        className={`${styles.centerLight} ${styles.centerLightRed} ${
          rank >= 1 ? styles.centerLightVisible : ''
        }`}
      />
      <span
        className={`${styles.glowRingOuter} ${styles.ringRed} ${
          rank >= 2 ? styles.glowRingVisible : ''
        }`}
      />
      <span
        className={`${styles.glowRingInner} ${styles.ringRed} ${
          rank >= 2 ? styles.glowRingVisible : ''
        }`}
      />
      <div
        className={`${styles.emblemScale} ${rank >= 3 ? styles.emblemScaleVisible : ''} ${
          rank >= 4 ? styles.emblemShake : ''
        }`}
      >
        <svg width="76" height="76" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="26" fill="#ef3548" />
          <path
            d="M22 22 L42 42"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
            className={`${styles.svgStrokePath} ${rank >= 4 ? styles.svgStrokePathDrawn : ''}`}
          />
          <path
            d="M42 22 L22 42"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
            className={`${styles.svgStrokePath} ${rank >= 4 ? styles.svgStrokePathDrawn : ''}`}
          />
        </svg>
      </div>
    </div>
  );
}

export function SosEmergencyVector({
  stage,
}: {
  stage: AnimationSequenceStage;
}) {
  const rank = stageRank(stage);

  return (
    <div className={styles.stageHero} aria-hidden="true">
      <span
        className={`${styles.centerLight} ${styles.centerLightRed} ${
          rank >= 1 ? styles.centerLightVisible : ''
        }`}
      />
      <span
        className={`${styles.glowRingOuter} ${styles.ringRed} ${
          rank >= 2 ? styles.glowRingVisible : ''
        } ${rank >= 3 ? styles.pulseEmergency : ''}`}
      />
      <span
        className={`${styles.glowRingInner} ${styles.ringRed} ${
          rank >= 2 ? styles.glowRingVisible : ''
        }`}
      />
      <div
        className={`${styles.emblemScale} ${rank >= 3 ? styles.emblemScaleVisible : ''}`}
      >
        <svg width="78" height="78" viewBox="0 0 64 64">
          <path
            d="M32 6 L54 14 V31 C54 44.5 44.6 54.4 32 58.5 C19.4 54.4 10 44.5 10 31 V14 Z"
            fill="#ef3548"
          />
          <path
            d="M32 20 V35"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.8"
            strokeLinecap="round"
            className={`${styles.svgStrokePath} ${rank >= 4 ? styles.svgStrokePathDrawn : ''}`}
          />
          <circle cx="32" cy="43.5" r="2.8" fill="#ffffff" />
        </svg>
      </div>
    </div>
  );
}

export function RouteJourneyVector({
  stage,
  completed = false,
}: {
  stage: AnimationSequenceStage;
  completed?: boolean;
}) {
  const rank = stageRank(stage);

  return (
    <div className={styles.stageHero} style={{ width: '240px', height: '140px' }} aria-hidden="true">
      <svg width="240" height="120" viewBox="0 0 240 120">
        <path
          d="M28 84 C75 84, 88 40, 134 40 C172 40, 184 72, 212 36"
          fill="none"
          stroke="#e2e5f3"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M28 84 C75 84, 88 40, 134 40 C172 40, 184 72, 212 36"
          fill="none"
          stroke={completed ? '#16a765' : '#4035f5'}
          strokeWidth="6"
          strokeLinecap="round"
          className={`${styles.routeSvgTrack} ${rank >= 2 ? styles.routeSvgTrackDrawn : ''}`}
        />
        <circle cx="28" cy="84" r="8" fill="#4035f5" stroke="#ffffff" strokeWidth="3" />
        <circle
          cx="212"
          cy="36"
          r="9"
          fill={completed ? '#16a765' : '#ef3548'}
          stroke="#ffffff"
          strokeWidth="3"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: completed ? '78%' : rank >= 4 ? '54%' : '20%',
          top: completed ? '24%' : rank >= 4 ? '32%' : '62%',
          transform: 'translate(-50%, -50%)',
          width: '34px',
          height: '34px',
          borderRadius: '999px',
          backgroundColor: completed ? '#16a765' : '#4035f5',
          color: '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 6px 14px rgba(17,21,47,0.2)',
          transition: 'left 650ms ease, top 650ms ease',
        }}
      >
        <Bus size={16} />
      </div>
    </div>
  );
}

export function CountingAmount({
  targetInr,
  active,
}: {
  targetInr: number;
  active: boolean;
}) {
  const [displayVal, setDisplayVal] = useState(
    prefersReducedMotion() ? targetInr : 0,
  );

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      setDisplayVal(targetInr);
      return;
    }

    const startMs = performance.now();
    const duration = 620;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startMs) / duration);
      const eased = 1 - (1 - progress) * (1 - progress);
      setDisplayVal(targetInr * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, targetInr]);

  return <span>₹{displayVal.toFixed(2)}</span>;
}

export function AnimatedStatusIcon({
  state,
}: {
  state: 'loading' | 'success' | 'error';
}) {
  if (state === 'loading') {
    return (
      <Loader2
        size={18}
        className={styles.inlineSpinner}
        aria-hidden="true"
      />
    );
  }
  if (state === 'error') {
    return <XCircle size={18} color="#ef3548" aria-hidden="true" />;
  }
  return <CheckCircle2 size={18} color="#16a765" aria-hidden="true" />;
}

export function AnimatedToast({
  toast,
  onDismiss,
}: {
  toast: AnimationToastItem;
  onDismiss: (id: string) => void;
}) {
  const color =
    toast.tone === 'success'
      ? '#16a765'
      : toast.tone === 'error'
        ? '#ef3548'
        : toast.tone === 'warning'
          ? '#d97706'
          : '#4035f5';

  return (
    <div className={styles.toastItem} role="status" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {toast.tone === 'error' ? (
          <AlertCircle size={18} color={color} aria-hidden="true" />
        ) : (
          <CheckCircle2 size={18} color={color} aria-hidden="true" />
        )}
        <div>
          <strong style={{ display: 'block', fontSize: '0.84375rem', color: '#11152f' }}>
            {toast.title}
          </strong>
          <span style={{ fontSize: '0.78rem', color: '#5d6480' }}>
            {toast.message}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification toast"
        style={{
          border: 0,
          background: 'transparent',
          color: '#777b9b',
          cursor: 'pointer',
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}

