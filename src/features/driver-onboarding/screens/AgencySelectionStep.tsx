'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Headphones, Search, ShieldCheck } from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { AgencyCard } from '@/features/driver-onboarding/components/AgencyCard';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { DEMO_TRANSIT_AGENCIES } from '@/features/driver-onboarding/constants';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import type { TransitAgency } from '@/features/driver-onboarding/types';
import styles from './OnboardingSteps.module.css';

export function AgencySelectionStep() {
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveAgencySelection,
    goToStep,
    editReturnToReview,
  } = useDriverOnboarding();

  const [query, setQuery] = useState('');
  const [agencies, setAgencies] = useState<readonly TransitAgency[]>(
    DEMO_TRANSIT_AGENCIES,
  );
  const [searching, setSearching] = useState(false);
  const [selectedAgency, setSelectedAgency] = useState<TransitAgency | null>(
    () =>
      DEMO_TRANSIT_AGENCIES.find(
        (a) => a.id === data.agencySelection?.agencyId,
      ) ?? DEMO_TRANSIT_AGENCIES[0] ?? null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSupportMsg, setShowSupportMsg] = useState(false);

  useEffect(() => {
    let active = true;
    setSearching(true);

    const timer = window.setTimeout(async () => {
      const res = await driverOnboardingService.searchAgencies(query);
      if (!active) return;
      setSearching(false);
      if (!res.ok || !res.data) {
        setErrorMsg(res.error ?? 'Failed to search agencies.');
        return;
      }
      setErrorMsg(null);
      setAgencies(res.data);
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleConfirm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedAgency) {
      setErrorMsg('Please select a transport agency to request membership.');
      return;
    }

    setErrorMsg(null);
    saveAgencySelection({
      agencyId: selectedAgency.id,
      agencyName: selectedAgency.name,
      agencyLocation: selectedAgency.location,
      fleetCountLabel: selectedAgency.fleetCountLabel,
      routesCountLabel: selectedAgency.routesCountLabel,
    });
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() =>
            goToStep(editReturnToReview ? 'REVIEW' : 'DETAILS_DOCUMENTS')
          }
          backLabel={editReturnToReview ? 'Back to Review' : 'Back to Details'}
        />
      }
    >
      <form onSubmit={handleConfirm} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Agency Membership</p>
            <h1 className={styles.heading}>Join Your Bus Agency</h1>
            <p className={styles.subtitle}>
              Select the agency you work with so we can connect you to the right
              routes and trips.
            </p>
          </div>

          <Image
            src="/images/driver/driver-thumbsup.png"
            alt="Driver thumbs up illustration"
            width={150}
            height={140}
            priority
            className={styles.heroIllustration}
          />
        </div>

        <ErrorMessage message={errorMsg} />

        <div className={styles.searchBar}>
          <Search size={18} color="#7c879e" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search agency by name or location"
            placeholder="Search agency by name or location..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.rawInput}
          />
        </div>

        <div className={styles.fieldsColumn}>
          <h2 className={styles.sectionCardTitle}>Available Agencies</h2>

          {searching ? (
            <LoadingState compact label="Searching registered agencies..." />
          ) : agencies.length === 0 ? (
            <div className={styles.agencyInfoNote}>
              <p className={styles.supportTitle}>
                No agencies matched &ldquo;{query}&rdquo;
              </p>
              <p className={styles.supportText}>
                Clear the search box to view all demo agency fixtures or contact
                support if your agency is not listed yet.
              </p>
              <div style={{ marginTop: '10px' }}>
                <SecondaryButton size="md" onClick={() => setQuery('')}>
                  Clear Search
                </SecondaryButton>
              </div>
            </div>
          ) : (
            <div
              className={styles.fieldsColumn}
              role="radiogroup"
              aria-label="Available bus agencies"
            >
              {agencies.map((agency) => (
                <AgencyCard
                  key={agency.id}
                  agency={agency}
                  selected={selectedAgency?.id === agency.id}
                  onSelect={(item) => {
                    setSelectedAgency(item);
                    if (errorMsg) setErrorMsg(null);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className={styles.supportBanner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={20} color="#0b46f6" aria-hidden="true" />
            <div>
              <p className={styles.supportTitle}>Don&apos;t see your agency?</p>
              <p className={styles.supportText}>
                Ask your agency owner to add you, or contact support if you need
                help.
              </p>
            </div>
          </div>

          <SecondaryButton
            size="md"
            onClick={() => setShowSupportMsg((prev) => !prev)}
          >
            <Headphones size={15} aria-hidden="true" />
            <span>Contact Support</span>
          </SecondaryButton>
        </div>

        {showSupportMsg ? (
          <div className={styles.agencyInfoNote} role="status">
            <strong>Support Placeholder:</strong> In production, Contact Support
            opens an agency onboarding ticket with ISHAARA Operations.
          </div>
        ) : null}

        <div className={styles.footerBar}>
          <PrimaryButton
            type="submit"
            variant="driver"
            size="lg"
            fullWidth
            disabled={!selectedAgency}
          >
            <span>
              {editReturnToReview
                ? 'Save Agency & Return to Review'
                : 'Join Agency & Review'}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

