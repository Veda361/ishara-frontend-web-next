'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bus,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { RoleBadge } from '@/components/auth/RoleBadge';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { resolveUserRouteDecision } from '@/features/auth/utils/routeDecision';
import styles from './AccountSelection.module.css';

export function AccountSelection() {
  const {
    hydrated,
    sessionStatus,
    sessionError,
    user,
    passengerProfile,
    driverProfile,
    refreshServerSession,
    resetSession,
    setIntendedRole,
  } = useAuthSession();

  const decision = resolveUserRouteDecision({
    sessionStatus: hydrated ? sessionStatus : 'loading',
    user,
    passengerProfile,
    driverProfile,
    targetPortal: 'SHARED',
  });

  const activeRole =
    user?.globalRole === 'INDIVIDUAL_DRIVER' || Boolean(driverProfile)
      ? ('DRIVER_CONDUCTOR' as const)
      : ('PASSENGER' as const);

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <PageContainer className={styles.topBarInner}>
          <Link href={APP_ROUTES.home} className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Welcome</span>
          </Link>

          <span className={styles.mockPill}>Better Auth Session</span>
        </PageContainer>
      </header>

      <main className={styles.main}>
        <PageContainer className={styles.shell}>
          <div className={styles.cardFrame}>
            <div className={styles.brandHeader}>
              <BrandLogo variant="pin" size="md" showTagline />
            </div>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Choose Your ISHAARA Workspace</h1>
              <p className={styles.subtitle}>
                Your active account and onboarding progress are restored directly from the ISHAARA server.
              </p>
            </div>

            {!hydrated || sessionStatus === 'loading' ? (
              <LoadingState label="Checking active ISHAARA session..." />
            ) : null}

            {hydrated && sessionStatus === 'error' ? (
              <div className={styles.stateBox} role="alert">
                <span className={styles.stateIconError} aria-hidden="true">
                  <AlertCircle size={22} />
                </span>
                <div className={styles.stateContent}>
                  <h2 className={styles.stateTitle}>Unable to verify session</h2>
                  <p className={styles.stateDescription}>
                    {sessionError ??
                      'Temporary network issue reaching the ISHAARA backend. Retry without losing your account state.'}
                  </p>
                  <div className={styles.stateActions}>
                    <PrimaryButton
                      variant="primary"
                      size="md"
                      onClick={() => void refreshServerSession()}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>Retry Session Check</span>
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            ) : null}

            {hydrated && sessionStatus === 'authenticated' && user ? (
              <div className={styles.summaryPanel} style={{ marginBottom: '20px' }}>
                <div className={styles.summaryHeader}>
                  <span className={styles.summaryEyebrow}>Signed-In Server Account</span>
                  <RoleBadge
                    role={activeRole}
                    label={
                      activeRole === 'DRIVER_CONDUCTOR'
                        ? driverProfile?.workflowStatus === 'APPROVED'
                          ? 'Approved Driver'
                          : 'Driver Account'
                        : passengerProfile?.isProfileCompleted
                          ? 'Verified Student'
                          : 'Passenger Account'
                    }
                  />
                </div>

                <p className={styles.summaryText} style={{ fontWeight: 700, marginBottom: '6px' }}>
                  {user.name} ({user.email.endsWith('@users.ishaara.local') ? (user.phoneNumber ?? 'Phone Account') : user.email})
                </p>
                <p className={styles.summaryText}>{decision.reason}</p>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '14px' }}>
                  <PrimaryButton
                    href={decision.redirectTo ?? APP_ROUTES.passenger.dashboard}
                    variant={activeRole === 'DRIVER_CONDUCTOR' ? 'driver' : 'gradient'}
                    size="md"
                  >
                    <span>Continue to My Workspace</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </PrimaryButton>

                  <SecondaryButton type="button" size="md" onClick={resetSession}>
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign Out &amp; Switch Account</span>
                  </SecondaryButton>
                </div>
              </div>
            ) : null}

            {hydrated && sessionStatus !== 'loading' ? (
              <div className={styles.workspaceGrid}>
                <div className={styles.summaryPanel}>
                  <div className={styles.summaryHeader}>
                    <span className={styles.summaryEyebrow}>Passenger / Student Portal</span>
                    <UserCheck size={18} color="#4035f5" aria-hidden="true" />
                  </div>
                  <p className={styles.summaryText}>
                    Search campus shuttles, compare fares, book rides, track drivers live, and manage saved locations.
                  </p>
                  <div style={{ marginTop: '14px' }}>
                    <PrimaryButton
                      href={`${APP_ROUTES.auth.login}?role=PASSENGER`}
                      variant="gradient"
                      size="md"
                      fullWidth
                      onClick={() => setIntendedRole('PASSENGER')}
                    >
                      <span>Sign In as Student / Passenger</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </PrimaryButton>
                  </div>
                </div>

                <div className={styles.summaryPanel}>
                  <div className={styles.summaryHeader}>
                    <span className={styles.summaryEyebrow}>Driver &amp; Conductor Portal</span>
                    <Bus size={18} color="#0b46f6" aria-hidden="true" />
                  </div>
                  <p className={styles.summaryText}>
                    Restore approved driver status, manage vehicles and KYC documents, publish journeys, and accept requests.
                  </p>
                  <div style={{ marginTop: '14px' }}>
                    <PrimaryButton
                      href={APP_ROUTES.driver.login}
                      variant="driver"
                      size="md"
                      fullWidth
                      onClick={() => setIntendedRole('DRIVER_CONDUCTOR')}
                    >
                      <span>Sign In as Driver / Conductor</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            ) : null}

            <div className={styles.infoPanel} style={{ marginTop: '16px' }}>
              <span className={styles.infoIcon} aria-hidden="true">
                <ShieldCheck size={18} />
              </span>
              <div className={styles.infoCopy}>
                <p className={styles.infoTitle}>Separate Student &amp; Driver Email Accounts</p>
                <p className={styles.infoBody}>
                  If you use two separate Google accounts (one for Student/Passenger and one for Driver), sign out first or choose your exact Gmail account when Google prompts you.
                </p>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </div>
  );
}
