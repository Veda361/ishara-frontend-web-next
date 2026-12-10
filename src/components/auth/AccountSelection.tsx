'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Info,
  RefreshCw,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { AccountList } from '@/components/auth/AccountList';
import { RoleBadge } from '@/components/auth/RoleBadge';
import { APP_ROUTES } from '@/config/routes';
import type { AccountListLoadState } from '@/features/authentication/types';
import {
  GOOGLE_AUTH_PLACEHOLDER,
  MOCK_GOOGLE_IDENTITY,
} from '@/features/authentication/data/mockAccounts';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  getContinueCtaLabel,
  getLoginDestinationForRole,
  getRoleNavigationTarget,
  resolveSelectedAccount,
} from '@/features/authentication/utils/accountRouting';
import type { LinkedAccount } from '@/types/auth';
import styles from './AccountSelection.module.css';

export interface AccountSelectionProps {
  initialAccounts: readonly LinkedAccount[];
  initialLoadState?: AccountListLoadState;
}

export function AccountSelection({
  initialAccounts,
  initialLoadState = 'ready',
}: AccountSelectionProps) {
  const router = useRouter();
  const { setIntendedRole } = useAuthSession();

  const [loadState, setLoadState] = useState<AccountListLoadState>(
    initialAccounts.length === 0 && initialLoadState === 'ready'
      ? 'empty'
      : initialLoadState,
  );
  const [accounts, setAccounts] = useState<readonly LinkedAccount[]>(initialAccounts);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    initialAccounts[0]?.id ?? null,
  );
  const [showGooglePlaceholder, setShowGooglePlaceholder] = useState(false);

  const selectedAccount = resolveSelectedAccount(accounts, selectedAccountId);
  const navigationTarget = selectedAccount
    ? getRoleNavigationTarget(selectedAccount.role)
    : null;
  const continueLabel = getContinueCtaLabel(selectedAccount);

  const handleContinue = () => {
    if (!selectedAccount) return;
    setIntendedRole(selectedAccount.role);
    router.push(getLoginDestinationForRole(selectedAccount.role));
  };

  const handlePreviewState = (nextState: AccountListLoadState) => {
    setShowGooglePlaceholder(false);
    setLoadState(nextState);
    if (nextState === 'empty') {
      setAccounts([]);
      setSelectedAccountId(null);
    } else if (nextState === 'ready') {
      setAccounts(initialAccounts);
      setSelectedAccountId(initialAccounts[0]?.id ?? null);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <PageContainer className={styles.topBarInner}>
          <Link href={APP_ROUTES.home} className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Welcome</span>
          </Link>

          <span className={styles.mockPill}>
            {MOCK_GOOGLE_IDENTITY.providerLabel}
          </span>
        </PageContainer>
      </header>

      <main className={styles.main}>
        <PageContainer className={styles.shell}>
          <div className={styles.cardFrame}>
            <div className={styles.brandHeader}>
              <BrandLogo variant="pin" size="md" showTagline />
            </div>

            <div className={styles.titleBlock}>
              <h1 className={styles.heading}>Select Your Account</h1>
              <p className={styles.subtitle}>
                We found the following account(s) linked with your Google login.
                Choose the account you want to continue with.
              </p>
            </div>

            {loadState === 'loading' ? (
              <div
                className={styles.workspaceGrid}
                aria-busy="true"
                aria-label="Loading linked accounts"
              >
                <div className={styles.skeletonList}>
                  <div className={styles.skeletonCard} />
                  <div className={styles.skeletonCard} />
                </div>
                <div className={styles.skeletonPanel} />
              </div>
            ) : null}

            {loadState === 'error' ? (
              <div className={styles.stateBox} role="alert">
                <span className={styles.stateIconError} aria-hidden="true">
                  <AlertCircle size={22} />
                </span>
                <div className={styles.stateContent}>
                  <h2 className={styles.stateTitle}>
                    Unable to load linked accounts
                  </h2>
                  <p className={styles.stateDescription}>
                    We could not retrieve your Google-linked ISHAARA profiles.
                    Please retry or switch Google accounts.
                  </p>
                  <div className={styles.stateActions}>
                    <PrimaryButton
                      variant="primary"
                      size="md"
                      onClick={() => handlePreviewState('ready')}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>Retry</span>
                    </PrimaryButton>
                    <PrimaryButton
                      variant="secondary"
                      size="md"
                      onClick={() => setShowGooglePlaceholder(true)}
                    >
                      Use a different Google account
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            ) : null}

            {loadState === 'empty' ? (
              <div className={styles.stateBox}>
                <span className={styles.stateIconNeutral} aria-hidden="true">
                  <UserX size={22} />
                </span>
                <div className={styles.stateContent}>
                  <h2 className={styles.stateTitle}>
                    No linked ISHAARA accounts found
                  </h2>
                  <p className={styles.stateDescription}>
                    No passenger or driver profiles are associated with{' '}
                    <strong>{MOCK_GOOGLE_IDENTITY.displayEmail}</strong>. Try
                    signing in with another Google account or return to the
                    welcome screen.
                  </p>
                  <div className={styles.stateActions}>
                    <PrimaryButton
                      variant="primary"
                      size="md"
                      onClick={() => setShowGooglePlaceholder(true)}
                    >
                      Use a different Google account
                    </PrimaryButton>
                    <PrimaryButton
                      href={APP_ROUTES.home}
                      variant="secondary"
                      size="md"
                    >
                      Back to Welcome
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            ) : null}

            {loadState === 'ready' && accounts.length > 0 ? (
              <div className={styles.workspaceGrid}>
                <section
                  className={styles.accountsColumn}
                  aria-label="Available linked accounts"
                >
                  <AccountList
                    accounts={accounts}
                    selectedAccountId={selectedAccountId}
                    onSelectAccount={setSelectedAccountId}
                  />
                </section>

                <aside
                  className={styles.contextColumn}
                  aria-label="Selected account details and actions"
                >
                  {selectedAccount && navigationTarget ? (
                    <div className={styles.summaryPanel}>
                      <div className={styles.summaryHeader}>
                        <span className={styles.summaryEyebrow}>
                          Active Selection
                        </span>
                        <RoleBadge
                          role={selectedAccount.role}
                          label={selectedAccount.roleLabel}
                        />
                      </div>

                      <p className={styles.summaryText}>
                        {navigationTarget.summary}
                      </p>

                      <dl className={styles.summaryMeta}>
                        <div className={styles.summaryMetaRow}>
                          <dt>Workspace</dt>
                          <dd>{selectedAccount.campusLabel}</dd>
                        </div>
                        <div className={styles.summaryMetaRow}>
                          <dt>Destination</dt>
                          <dd className={styles.routeCode}>
                            {navigationTarget.destination}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : null}

                  <div className={styles.infoPanel}>
                    <span className={styles.infoIcon} aria-hidden="true">
                      <Info size={18} />
                    </span>
                    <div className={styles.infoCopy}>
                      <p className={styles.infoTitle}>Using the wrong account?</p>
                      <p className={styles.infoBody}>
                        If you don&apos;t see the driver account or want to use
                        a different Google account, you can sign out and try
                        again.
                      </p>
                    </div>
                  </div>

                  <div className={styles.actionStack}>
                    <PrimaryButton
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!selectedAccount}
                      onClick={handleContinue}
                    >
                      <span>{continueLabel}</span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </PrimaryButton>

                    <PrimaryButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() =>
                        setShowGooglePlaceholder((previous) => !previous)
                      }
                    >
                      Use a different Google account
                    </PrimaryButton>
                  </div>
                </aside>
              </div>
            ) : null}

            {showGooglePlaceholder ? (
              <div
                className={styles.oauthNotice}
                role="status"
                aria-live="polite"
              >
                <span className={styles.oauthIcon} aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <div className={styles.oauthBody}>
                  <p className={styles.oauthTitle}>
                    Google OAuth Integration Boundary (Phase 2)
                  </p>
                  <p className={styles.oauthMessage}>
                    {GOOGLE_AUTH_PLACEHOLDER.message}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.dismissBtn}
                  onClick={() => setShowGooglePlaceholder(false)}
                >
                  Dismiss
                </button>
              </div>
            ) : null}

            <div className={styles.devStateBar}>
              <span className={styles.devStateLabel}>
                Development state preview:
              </span>
              <div className={styles.devStateButtons}>
                {(
                  [
                    ['ready', 'Linked Accounts (2)'],
                    ['empty', 'Empty State'],
                    ['loading', 'Loading'],
                    ['error', 'Error'],
                  ] as const
                ).map(([stateKey, label]) => (
                  <button
                    key={stateKey}
                    type="button"
                    onClick={() => handlePreviewState(stateKey)}
                    className={
                      loadState === stateKey
                        ? styles.devChipActive
                        : styles.devChip
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </div>
  );
}

