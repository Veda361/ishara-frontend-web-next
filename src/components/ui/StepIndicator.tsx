import { cn } from '@/lib/utils';
import styles from './StepIndicator.module.css';

export interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  label?: string;
  showProgressBar?: boolean;
  className?: string;
}

export function StepIndicator({
  currentStep,
  totalSteps,
  label,
  showProgressBar = false,
  className,
}: StepIndicatorProps) {
  const clampedStep = Math.max(1, Math.min(currentStep, totalSteps));
  const resolvedLabel = label ?? `STEP ${clampedStep} OF ${totalSteps}`;

  return (
    <div className={cn(styles.root, className)}>
      <span className={styles.label}>{resolvedLabel}</span>
      {showProgressBar ? (
        <div
          className={styles.track}
          role="progressbar"
          aria-valuenow={clampedStep}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label={resolvedLabel}
        >
          {Array.from({ length: totalSteps }, (_, index) => {
            const active = index < clampedStep;
            return (
              <span
                key={index}
                className={cn(styles.segment, active && styles.segmentActive)}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

