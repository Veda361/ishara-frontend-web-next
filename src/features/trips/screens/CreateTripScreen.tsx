'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Send, ShieldAlert } from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  canAccessDriverDashboard,
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import statusStyles from '@/features/driver-onboarding/screens/StatusScreens.module.css';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import { DetectedTripDetails } from '@/features/trips/components/DetectedTripDetails';
import { EditTripForm } from '@/features/trips/components/EditTripForm';
import { MicrophoneButton } from '@/features/trips/components/MicrophoneButton';
import { VoiceAssistantCard } from '@/features/trips/components/VoiceAssistantCard';
import { VoiceSuggestionCard } from '@/features/trips/components/VoiceSuggestionCard';
import { VoiceTranscriptCard } from '@/features/trips/components/VoiceTranscriptCard';
import { VOICE_SUGGESTIONS } from '@/features/trips/constants';
import { useTripCreation } from '@/features/trips/hooks/useTripCreation';
import { useVoiceRecognition } from '@/features/trips/hooks/useVoiceRecognition';
import {
  parseVoiceTranscriptToDraft,
  validateTripDraft,
} from '@/features/trips/schemas/tripSchemas';
import type { TripDraftInput, VoiceSuggestionItem } from '@/features/trips/types';
import styles from './CreateTripScreen.module.css';

export function CreateTripScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'DRIVER_CONDUCTOR',
    requireApprovedDriver: true,
    requirePublishingPermission: true,
  });
  const { data: driverData } = useDriverOnboarding();
  const {
    draft,
    confirmationState,
    transcript,
    setVoiceDetectedDraft,
    updateConfirmedDraft,
    createTripFromDraft,
  } = useTripCreation();

  const [formModalMode, setFormModalMode] = useState<'EDIT' | 'MANUAL' | null>(
    null,
  );
  const [sosDialogOpen, setSosDialogOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const handleRecognized = useCallback(
    (spokenText: string) => {
      const parsed = parseVoiceTranscriptToDraft(spokenText);
      setVoiceDetectedDraft({
        draft: parsed.draft,
        transcript: spokenText,
        demoDistanceKm: parsed.demoDistanceKm,
      });
      setCreateError(null);
    },
    [setVoiceDetectedDraft],
  );

  const {
    voiceState,
    transcript: liveTranscript,
    errorMessage: voiceError,
    isMockTranscript,
    startListening,
    stopListening,
    simulateVoiceCommand,
  } = useVoiceRecognition({
    onTranscriptRecognized: handleRecognized,
  });

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Voice-Powered Trip Creation" />
    );
  }

  if (!canAccessDriverDashboard(driverData)) {
    return (
      <OnboardingShell maxWidth="sm">
        <div className={statusStyles.heroBanner}>
          <span className={statusStyles.badgePending}>ACCESS LOCKED</span>
          <h1 className={statusStyles.heading}>Complete Driver Readiness First</h1>
          <p className={statusStyles.subtitle}>
            Finish verification and readiness checks before creating trips.
          </p>
          <PrimaryButton
            href={getDriverResumeDestination(driverData)}
            variant="driver"
            size="lg"
          >
            Continue Setup
          </PrimaryButton>
        </div>
      </OnboardingShell>
    );
  }

  const handleSuggestionSelect = (suggestion: VoiceSuggestionItem) => {
    setCreateError(null);
    simulateVoiceCommand(suggestion.command);
  };

  const handleMicToggle = () => {
    if (voiceState === 'LISTENING') {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleFormSave = (nextDraft: TripDraftInput) => {
    const mode = formModalMode === 'MANUAL' ? 'MANUAL' : 'VOICE';
    updateConfirmedDraft(nextDraft, mode);
    setFormModalMode(null);
    setCreateError(null);
  };

  const handleCreateTrip = async () => {
    if (creating) return;

    const validation = validateTripDraft(draft);
    if (!validation.success || !validation.data) {
      setCreateError(
        validation.formError ??
          'Speak a command, choose a suggestion, or tap Type instead to complete trip details.',
      );
      return;
    }

    setCreateError(null);
    setCreating(true);

    const result = await createTripFromDraft(validation.data);
    if (!result.ok || !result.trip) {
      setCreateError(result.error ?? 'Could not create trip. Please retry.');
      setCreating(false);
      return;
    }

    router.push(APP_ROUTES.driver.tripReady(result.trip.id));
  };

  const activeTranscript = liveTranscript || transcript;
  const hasTripDetails = confirmationState !== 'NONE';

  return (
    <DriverAppShell
      activeTab="trips"
      driverTypeBadge={
        driverData.driverType === 'AGENCY'
          ? 'Agency Driver'
          : 'Individual Driver'
      }
    >
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.pageHeader}>
            <button
              type="button"
              onClick={() => router.push(`${APP_ROUTES.driver.dashboard}?tab=trips`)}
              className={styles.backBtn}
              aria-label="Back to Trips"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Create Trip</h1>
              <p className={styles.subtitle}>Using Voice Agent</p>
            </div>

            <span className={styles.headerSpacer} aria-hidden="true" />
          </header>

          <VoiceAssistantCard />

          <VoiceSuggestionCard
            suggestions={VOICE_SUGGESTIONS}
            onSelect={handleSuggestionSelect}
            disabled={creating}
          />

          <MicrophoneButton
            voiceState={voiceState}
            onMicToggle={handleMicToggle}
            onSosClick={() => setSosDialogOpen(true)}
            onTypeInstead={() => setFormModalMode('MANUAL')}
          />

          <ErrorMessage message={voiceError} />

          <VoiceTranscriptCard
            voiceState={voiceState}
            transcript={activeTranscript}
            isMockTranscript={isMockTranscript}
          />

          <DetectedTripDetails
            draft={draft}
            confirmationState={confirmationState}
            onEdit={() => setFormModalMode('EDIT')}
          />

          <ErrorMessage message={createError} />

          {creating ? (
            <LoadingState compact label="Creating mock trip..." />
          ) : null}

          <div className={styles.createCtaWrap}>
            <PrimaryButton
              variant="driver"
              size="lg"
              fullWidth
              disabled={creating || !hasTripDetails}
              onClick={handleCreateTrip}
            >
              <Send size={18} aria-hidden="true" />
              <span>{creating ? 'Creating Trip...' : 'Create Trip'}</span>
            </PrimaryButton>
          </div>
        </div>
      </main>

      {formModalMode ? (
        <EditTripForm
          mode={formModalMode}
          initialDraft={draft}
          onSave={handleFormSave}
          onCancel={() => setFormModalMode(null)}
        />
      ) : null}

      {sosDialogOpen ? (
        <div
          className={styles.dialogBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-dialog-title"
        >
          <div className={styles.dialogCard}>
            <span className={styles.sosBadgeIcon} aria-hidden="true">
              <ShieldAlert size={24} />
            </span>
            <h2 id="sos-dialog-title" className={styles.dialogTitle}>
              Emergency SOS Assistance
            </h2>
            <p className={styles.dialogBody}>
              This action is reserved for real-time emergency dispatch and
              campus safety escalation. In this frontend-only phase, no real
              emergency calls or notifications are triggered.
            </p>
            <div className={styles.dialogActions}>
              <SecondaryButton size="md" onClick={() => setSosDialogOpen(false)}>
                Close
              </SecondaryButton>
            </div>
          </div>
        </div>
      ) : null}
    </DriverAppShell>
  );
}

