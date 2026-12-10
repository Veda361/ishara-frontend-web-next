'use client';

import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './OnboardingHeader.module.css';

export interface OnboardingProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function OnboardingProgress({
  currentStep,
  totalSteps,
}: OnboardingProgressProps) {
  return (
    <div
      className={styles.progressTrack}
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-label={`Step ${currentStep} of ${totalSteps}`}
    >
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNum = index + 1;
        const completedOrCurrent = stepNum <= currentStep;
        return (
          <div key={stepNum} className={styles.progressNode}>
            <span
              className={cn(
                styles.dot,
                completedOrCurrent && styles.dotActive,
              )}
            />
            {index < totalSteps - 1 ? (
              <span
                className={cn(
                  styles.connector,
                  stepNum < currentStep && styles.connectorActive,
                )}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export interface OnboardingHeaderProps {
  title?: string;
  currentStep?: number;
  totalSteps?: number;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: React.ReactNode;
}

export function OnboardingHeader({
  title,
  currentStep,
  totalSteps,
  onBack,
  backLabel = 'Back',
  rightSlot,
}: OnboardingHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className={styles.backBtn}
            aria-label={backLabel}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className={styles.center}>
        {currentStep && totalSteps ? (
          <OnboardingProgress currentStep={currentStep} totalSteps={totalSteps} />
        ) : title ? (
          <span className={styles.title}>{title}</span>
        ) : null}
      </div>

      <div className={styles.right}>
        {rightSlot ? (
          rightSlot
        ) : currentStep && totalSteps ? (
          <span className={styles.stepText}>
            {currentStep} of {totalSteps}
          </span>
        ) : null}
      </div>
    </header>
  );
}

