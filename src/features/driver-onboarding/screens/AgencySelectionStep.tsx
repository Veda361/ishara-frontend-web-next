'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingInput } from '@/features/driver-onboarding/components/OnboardingInput';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import type { InvitationValidationDto } from '@ishaara/shared-types';
import styles from './OnboardingSteps.module.css';

export function AgencySelectionStep() {
  const { user, driverProfile, refreshServerSession } = useAuthSession();
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveAgencySelection,
    syncFromServer,
    goToStep,
    editReturnToReview,
  } = useDriverOnboarding();

  const [tokenInput, setTokenInput] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [invitation, setInvitation] = useState<InvitationValidationDto | null>(
    null,
  );
  const [activeToken, setActiveToken] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const serverAssociations = driverProfile?.agencyAssociations ?? [];
  const serverDriverMemberships =
    user?.agencyMemberships.filter((m) => m.role === 'AGENCY_DRIVER') ?? [];

  const handleInspectToken = async () => {
    if (inspecting || accepting) return;
    setErrorMsg(null);
    setStatusNote(null);

    const clean = tokenInput.trim();
    if (clean.length < 16) {
      setErrorMsg(
        'Enter the complete agency invitation token (at least 16 characters).',
      );
      return;
    }

    setInspecting(true);
    const res = await driverOnboardingService.inspectInvitation(clean);
    if (!res.ok || !res.data) {
      setInvitation(null);
      setErrorMsg(res.error ?? 'Unable to validate this invitation token.');
      setInspecting(false);
      return;
    }

    setActiveToken(clean);
    setInvitation(res.data);
    setInspecting(false);
  };

  const handleAcceptToken = async () => {
    if (!activeToken || accepting) return;
    setAccepting(true);
    setErrorMsg(null);

    const res = await driverOnboardingService.acceptInvitation(activeToken);
    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Unable to accept agency invitation.');
      setAccepting(false);
      return;
    }

    setTokenInput('');
    setActiveToken('');
    setInvitation(null);
    await refreshServerSession();
    await syncFromServer();

    saveAgencySelection({
      agencyId: res.data.agencyId,
      agencyName: invitation?.agencyName ?? 'Associated Transport Agency',
      agencyLocation: 'Agency Partner Hub',
      fleetCountLabel: 'Agency invitation accepted',
      assignedVehicleLabel: 'Assigned by agency owner',
      assignedRouteLabel: 'Configured via agency operational policy',
      requestedAt: new Date().toISOString(),
    });
    setStatusNote('Invitation accepted and agency driver profile linked.');
    setAccepting(false);
  };

  const handleContinueWithExistingAgency = () => {
    const assoc = serverAssociations[0];
    const membership = serverDriverMemberships[0];
    const agencyId = assoc?.agencyId ?? membership?.agencyId;
    const agencyName = assoc?.agencyName ?? membership?.agencyName;

    if (!agencyId || !agencyName) {
      setErrorMsg(
        'Accept an agency invitation token before continuing with agency driver onboarding.',
      );
      return;
    }

    saveAgencySelection({
      agencyId,
      agencyName,
      agencyLocation: 'Agency Partner Hub',
      fleetCountLabel: assoc?.canPublishJourneys
        ? 'Authorized to publish journeys'
        : 'Awaiting agency publishing authorization',
      assignedVehicleLabel:
        (data.approvedVehiclesCount ?? 0) > 0
          ? `${data.approvedVehiclesCount} verified vehicle(s)`
          : 'Awaiting assigned verified vehicle',
      assignedRouteLabel: 'Agency operational policy',
      requestedAt: assoc?.joinedAt ?? new Date().toISOString(),
    });
  };

  const hasLinkedAgency =
    serverAssociations.length > 0 ||
    serverDriverMemberships.some((m) => m.status === 'ACTIVE');

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() =>
            goToStep(editReturnToReview ? 'REVIEW' : 'DRIVER_TYPE')
          }
          backLabel={
            editReturnToReview ? 'Back to Review' : 'Back to Driver Type'
          }
        />
      }
    >
      <div className={styles.stepForm}>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Agency Association</p>
            <h1 className={styles.heading}>Link Your Transport Agency</h1>
            <p className={styles.subtitle}>
              Agency drivers join through a secure invitation token issued by
              their agency owner on ISHAARA.
            </p>
          </div>
        </div>

        <ErrorMessage message={errorMsg} />

        {statusNote ? (
          <div className={styles.sectionCard} role="status">
            <p className={styles.sectionCardTitle}>{statusNote}</p>
          </div>
        ) : null}

        {hasLinkedAgency ? (
          <section className={styles.sectionCard}>
            <div className={styles.sectionCardHeader}>
              <span className={styles.sectionCircleIcon} aria-hidden="true">
                <ShieldCheck size={20} />
              </span>
              <div>
                <h2 className={styles.sectionCardTitle}>
                  Active Agency Association Found
                </h2>
                <p className={styles.sectionCardSub}>
                  {serverAssociations[0]?.agencyName ??
                    serverDriverMemberships[0]?.agencyName}{' '}
                  (
                  {serverAssociations[0]?.approvalStatus ??
                    serverDriverMemberships[0]?.status}
                  )
                </p>
              </div>
            </div>

            <PrimaryButton
              type="button"
              variant="driver"
              size="lg"
              fullWidth
              onClick={handleContinueWithExistingAgency}
            >
              <span>Continue with Linked Agency</span>
              <ArrowRight size={18} aria-hidden="true" />
            </PrimaryButton>
          </section>
        ) : null}

        <section className={styles.sectionCard}>
          <div className={styles.sectionCardHeader}>
            <span className={styles.sectionCircleIcon} aria-hidden="true">
              <Building2 size={20} />
            </span>
            <div>
              <h2 className={styles.sectionCardTitle}>
                Accept Agency Invitation Token
              </h2>
              <p className={styles.sectionCardSub}>
                Paste the invitation token sent by your transport agency owner.
              </p>
            </div>
          </div>

          <OnboardingInput
            id="step-agency-token"
            label="Invitation Token"
            icon={KeyRound}
          >
            <input
              id="step-agency-token"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste token from your invitation email/SMS"
              className={styles.rawInput}
            />
          </OnboardingInput>

          <SecondaryButton
            type="button"
            size="md"
            fullWidth
            onClick={() => void handleInspectToken()}
            disabled={inspecting || accepting}
          >
            {inspecting ? 'Validating Token...' : 'Inspect Invitation'}
          </SecondaryButton>

          {inspecting ? (
            <LoadingState compact label="Checking invitation with server..." />
          ) : null}

          {invitation ? (
            <div className={styles.infoBanner}>
              <div>
                <p className={styles.sectionCardTitle}>
                  {invitation.agencyName} ({invitation.agencySlug})
                </p>
                <p className={styles.sectionCardSub}>
                  Role: {invitation.targetRole} · Status: {invitation.status}
                </p>
              </div>

              {invitation.valid && invitation.status === 'PENDING' ? (
                <PrimaryButton
                  type="button"
                  variant="driver"
                  size="md"
                  onClick={() => void handleAcceptToken()}
                  disabled={accepting}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {accepting ? 'Accepting...' : 'Accept & Link Agency'}
                  </span>
                </PrimaryButton>
              ) : null}
            </div>
          ) : null}

          <Link href={APP_ROUTES.driver.invitations}>
            <SecondaryButton type="button" size="md" fullWidth>
              Open Full Invitation Inspector
            </SecondaryButton>
          </Link>
        </section>
      </div>
    </OnboardingShell>
  );
}
