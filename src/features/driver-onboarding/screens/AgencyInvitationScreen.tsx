'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  KeyRound,
  LogIn,
  ShieldCheck,
  XCircle,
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
import statusStyles from './StatusScreens.module.css';

export interface AgencyInvitationScreenProps {
  initialToken?: string;
}

function describeInvitationError(code?: string, fallback?: string): string {
  switch (code) {
    case 'INVITATION_NOT_FOUND':
      return 'This invitation token was not found. Ask your agency owner to verify or resend your invitation link.';
    case 'INVITATION_EXPIRED':
      return 'This invitation has expired. Ask your agency owner to resend a fresh invitation.';
    case 'INVITATION_INACTIVE':
      return 'This invitation has been revoked or declined and can no longer be used.';
    case 'INVITATION_ALREADY_USED':
      return 'This invitation token has already been accepted by another account and cannot be reused.';
    case 'INVITATION_IDENTITY_MISMATCH':
      return 'Your signed-in account phone number or verified email does not match the recipient details on this invitation.';
    default:
      return fallback ?? 'Unable to validate this agency invitation token.';
  }
}

export function AgencyInvitationScreen({
  initialToken = '',
}: AgencyInvitationScreenProps) {
  const router = useRouter();
  const {
    sessionStatus,
    user,
    refreshServerSession,
  } = useAuthSession();
  const { syncFromServer } = useDriverOnboarding();

  const [tokenInput, setTokenInput] = useState(initialToken);
  const [activeToken, setActiveToken] = useState(initialToken);
  const [inspecting, setInspecting] = useState(false);
  const [acting, setActing] = useState<'accept' | 'reject' | null>(null);
  const [invitation, setInvitation] = useState<InvitationValidationDto | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [completedMessage, setCompletedMessage] = useState<string | null>(null);

  const inspectToken = useCallback(async (rawToken: string) => {
    const clean = rawToken.trim();
    if (!clean) {
      setInvitation(null);
      setErrorMsg('Enter your agency invitation token to view invitation details.');
      setErrorCode(undefined);
      return;
    }

    setInspecting(true);
    setErrorMsg(null);
    setErrorCode(undefined);
    setCompletedMessage(null);

    const res = await driverOnboardingService.inspectInvitation(clean);
    if (!res.ok || !res.data) {
      setInvitation(null);
      setErrorCode(res.code);
      setErrorMsg(describeInvitationError(res.code, res.error));
      setInspecting(false);
      return;
    }

    setActiveToken(clean);
    setInvitation(res.data);
    setInspecting(false);
  }, []);

  useEffect(() => {
    if (initialToken) {
      void inspectToken(initialToken);
    }
  }, [initialToken, inspectToken]);

  const handleInspectSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (inspecting || acting) return;
    void inspectToken(tokenInput);
  };

  const handleAccept = async () => {
    if (!activeToken || acting || sessionStatus !== 'authenticated') return;
    setActing('accept');
    setErrorMsg(null);
    setErrorCode(undefined);

    const res = await driverOnboardingService.acceptInvitation(activeToken);
    if (!res.ok || !res.data) {
      setErrorCode(res.code);
      setErrorMsg(describeInvitationError(res.code, res.error));
      setActing(null);
      return;
    }

    // Clear raw token state immediately after processing so tokens cannot linger or replay
    setTokenInput('');
    setActiveToken('');
    await refreshServerSession();
    await syncFromServer();

    setCompletedMessage(
      res.data.alreadyAccepted
        ? 'You already accepted this invitation. Your agency membership has been restored.'
        : 'Agency invitation accepted! Redirecting you to your agency membership status.',
    );
    setActing(null);
    router.replace(APP_ROUTES.driver.agencyStatus);
  };

  const handleReject = async () => {
    if (!activeToken || acting || sessionStatus !== 'authenticated') return;
    setActing('reject');
    setErrorMsg(null);
    setErrorCode(undefined);

    const res = await driverOnboardingService.rejectInvitation(activeToken);
    if (!res.ok) {
      setErrorCode(res.code);
      setErrorMsg(describeInvitationError(res.code, res.error));
      setActing(null);
      return;
    }

    setTokenInput('');
    setActiveToken('');
    setInvitation(null);
    setCompletedMessage('Invitation declined. The invitation token has been cleared.');
    setActing(null);
    router.replace(APP_ROUTES.driver.onboarding);
  };

  const isAuthenticated = sessionStatus === 'authenticated' && Boolean(user);
  const canRespond =
    isAuthenticated &&
    invitation !== null &&
    invitation.valid &&
    invitation.status === 'PENDING' &&
    !acting;

  const loginReturnHref = activeToken
    ? `${APP_ROUTES.driver.login}?next=${encodeURIComponent(
        APP_ROUTES.driver.invitationToken(activeToken),
      )}`
    : APP_ROUTES.driver.login;

  return (
    <OnboardingShell
      maxWidth="sm"
      header={
        <OnboardingHeader
          title="Agency Driver Invitation"
          onBack={() => router.push(APP_ROUTES.driver.onboarding)}
          backLabel="Driver Onboarding"
        />
      }
    >
      <div className={statusStyles.stack}>
        <div className={statusStyles.statusHeroRow}>
          <div>
            <span className={statusStyles.badgeBlue}>INVITATION WORKFLOW</span>
            <h1 className={statusStyles.heading}>Join Your Transport Agency</h1>
            <p className={statusStyles.subtitle}>
              Inspect your server-issued agency invitation token before associating your
              driver profile with a transport agency.
            </p>
          </div>
        </div>

        <ErrorMessage message={errorMsg} />

        {completedMessage ? (
          <div className={statusStyles.infoCard} role="status">
            <span className={statusStyles.infoIcon} aria-hidden="true">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <p className={statusStyles.infoTitle}>Invitation Updated</p>
              <p className={statusStyles.infoBody}>{completedMessage}</p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleInspectSubmit} className={statusStyles.stack} noValidate>
          <OnboardingInput
            id="agency-invitation-token"
            label="Invitation Token"
            icon={KeyRound}
            error={errorCode === 'INVALID_TOKEN_FORMAT' ? errorMsg ?? undefined : undefined}
          >
            <input
              id="agency-invitation-token"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste your agency invitation token"
              disabled={inspecting || acting !== null}
              style={{
                width: '100%',
                border: 0,
                outline: 'none',
                background: 'transparent',
                fontSize: '0.95rem',
                fontWeight: 600,
              }}
            />
          </OnboardingInput>

          <SecondaryButton
            type="submit"
            size="md"
            fullWidth
            disabled={inspecting || acting !== null}
          >
            {inspecting ? 'Checking Invitation Token...' : 'Validate Invitation Token'}
          </SecondaryButton>
        </form>

        {inspecting ? (
          <LoadingState compact label="Inspecting invitation with server..." />
        ) : null}

        {invitation ? (
          <section className={statusStyles.summaryCard} aria-label="Invitation details">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className={statusStyles.summaryIconCircle} aria-hidden="true">
                    <Building2 size={20} />
                  </span>
                  <div>
                    <p className={statusStyles.summaryValue}>{invitation.agencyName}</p>
                    <p className={statusStyles.summarySub}>
                      Agency Slug: {invitation.agencySlug} · Role: {invitation.targetRole}
                    </p>
                  </div>
                </div>

                <span
                  className={
                    invitation.valid && invitation.status === 'PENDING'
                      ? statusStyles.badgeApproved
                      : statusStyles.badgeRejected
                  }
                >
                  {invitation.status}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.84rem',
                  color: '#5a6082',
                }}
              >
                <Calendar size={15} aria-hidden="true" />
                <span>
                  Expires:{' '}
                  {new Date(invitation.expiresAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </div>

              {!invitation.valid || invitation.status !== 'PENDING' ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: '#fff5f5',
                    color: '#a32222',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                  }}
                >
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>
                    This invitation is marked {invitation.status} and cannot be accepted.
                  </span>
                </div>
              ) : null}

              {invitation.valid && invitation.status === 'PENDING' && !isAuthenticated ? (
                <div className={statusStyles.infoCard}>
                  <span className={statusStyles.infoIcon} aria-hidden="true">
                    <ShieldCheck size={18} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <p className={statusStyles.infoTitle}>Sign in to verify recipient identity</p>
                    <p className={statusStyles.infoBody}>
                      ISHAARA verifies that your authenticated phone number or email
                      matches the invitation before associating you with{' '}
                      {invitation.agencyName}.
                    </p>
                  </div>
                  <Link href={loginReturnHref}>
                    <PrimaryButton type="button" variant="driver" size="md">
                      <LogIn size={16} aria-hidden="true" />
                      <span>Sign In</span>
                    </PrimaryButton>
                  </Link>
                </div>
              ) : null}

              {canRespond ? (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                  <PrimaryButton
                    type="button"
                    variant="driver"
                    size="lg"
                    onClick={() => void handleAccept()}
                    disabled={acting !== null}
                  >
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>
                      {acting === 'accept' ? 'Accepting...' : 'Accept Agency Invitation'}
                    </span>
                  </PrimaryButton>

                  <SecondaryButton
                    type="button"
                    size="lg"
                    onClick={() => void handleReject()}
                    disabled={acting !== null}
                  >
                    <XCircle size={18} aria-hidden="true" />
                    <span>{acting === 'reject' ? 'Declining...' : 'Decline'}</span>
                  </SecondaryButton>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}
      </div>
    </OnboardingShell>
  );
}

