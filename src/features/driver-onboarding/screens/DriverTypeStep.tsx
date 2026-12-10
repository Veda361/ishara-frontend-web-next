'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { DriverTypeSelector } from '@/features/driver-onboarding/components/DriverTypeSelector';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import type { DriverType } from '@/features/driver-onboarding/types';
import styles from './OnboardingSteps.module.css';

export function DriverTypeStep() {
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveDriverType,
    goToStep,
    editReturnToReview,
  } = useDriverOnboarding();

  const [selectedType, setSelectedType] = useState<DriverType | null>(
    data.driverType,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedType) {
      setErrorMsg(
        'Select either Individual Driver or Agency Driver to continue.',
      );
      return;
    }

    setErrorMsg(null);
    saveDriverType(selectedType);
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() => goToStep(editReturnToReview ? 'REVIEW' : 'BASIC_DETAILS')}
          backLabel={editReturnToReview ? 'Back to Review' : 'Back to Basic Details'}
        />
      }
    >
      <form onSubmit={handleSubmit} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <h1 className={styles.heading}>
              How would you like to work with ISHAARA?
            </h1>
            <p className={styles.subtitle}>
              Choose how you want to operate as an ISHAARA driver. You can change
              this selection before final submission.
            </p>
          </div>
        </div>

        <ErrorMessage message={errorMsg} />

        <DriverTypeSelector
          value={selectedType}
          onSelect={(next) => {
            setSelectedType(next);
            if (errorMsg) setErrorMsg(null);
          }}
        />

        <div className={styles.footerBar}>
          <PrimaryButton
            type="submit"
            variant="driver"
            size="lg"
            fullWidth
            disabled={!selectedType}
          >
            <span>
              {editReturnToReview
                ? 'Save Driver Type'
                : selectedType === 'INDIVIDUAL'
                  ? 'Continue as Individual'
                  : selectedType === 'AGENCY'
                    ? 'Continue with Agency'
                    : 'Select an option to continue'}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

