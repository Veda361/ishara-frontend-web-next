'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Phone, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { FormField } from '@/components/ui/FormField';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  normalizeIndianPhoneDigits,
  validatePhoneInput,
} from '@/features/auth/schemas/authSchemas';
import { authService } from '@/features/auth/services/authService';
import type { AccountRole } from '@/types/auth';
import styles from './LoginView.module.css';

export interface LoginViewProps {
  initialRole?: AccountRole;
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginView({ initialRole }: LoginViewProps) {
  const router = useRouter();
  const {
    state,
    setIntendedRole,
    beginOtpChallenge,
    completePassengerGoogleAuth,
  } = useAuthSession();

  const activeRole = initialRole ?? state.intendedRole;

  useEffect(() => {
    if (initialRole && initialRole !== state.intendedRole) {
      setIntendedRole(initialRole);
    }
  }, [initialRole, setIntendedRole, state.intendedRole]);

  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [phoneDigits, setPhoneDigits] = useState('9876543210');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [showTerms, setShowTerms] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<'google' | 'phone' | null>(null);

  const isBusy = submittingMode !== null;

  const handleGoogleContinue = async (simulateReturningStudent = false) => {
    setFormError(null);
    setPhoneError(null);
    setGoogleNotice(null);
    setSubmittingMode('google');

    const res = await authService.startGoogleSignIn(activeRole, {
      simulateReturningStudent,
    });
    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Unable to initialize Google sign-in.');
      setSubmittingMode(null);
      return;
    }

    // Student / Passenger journey: automatically initialize Student profile without role selection
    if (activeRole === 'PASSENGER') {
      completePassengerGoogleAuth({
        email: res.data.email,
        displayName: res.data.displayName,
        avatarUrl: res.data.avatarUrl,
        suggestedPhoneDigits: res.data.suggestedPhoneDigits,
        existingProfile: res.data.existingProfile,
      });

      if (res.data.profileComplete && res.data.existingProfile) {
        router.push(APP_ROUTES.passenger.dashboard);
      } else {
        router.push(APP_ROUTES.passenger.setupProfile);
      }
      return;
    }

    // Driver flow preserves phone OTP verification step
    setGoogleNotice(
      `Development mock Google session (${res.data.email}) ready. Confirm your mobile number below to receive a verification code.`,
    );
    setPhoneDigits(res.data.suggestedPhoneDigits);
    setShowPhoneForm(true);
    setSubmittingMode(null);
  };

  const handlePhoneButtonClick = () => {
    setFormError(null);
    setShowPhoneForm(true);
  };

  const handlePhoneSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validatePhoneInput(phoneDigits);
    if (!validation.success || !validation.data) {
      setPhoneError(validation.fieldErrors.phoneNumber ?? 'Enter a valid mobile number.');
      return;
    }

    setPhoneError(null);
    setSubmittingMode('phone');

    const res = await authService.requestPhoneOtp(validation.data.phoneDigits);
    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Could not send OTP verification code.');
      setSubmittingMode(null);
      return;
    }

    beginOtpChallenge({
      challenge: res.data,
      authMethod: googleNotice ? 'GOOGLE_MOCK' : 'PHONE_OTP',
      intendedRole: activeRole,
      googleEmail: googleNotice ? 'rohan.verma.dev@example.edu' : undefined,
      postOtpRoute:
        activeRole === 'PASSENGER'
          ? APP_ROUTES.passenger.setupProfile
          : undefined,
    });

    router.push(APP_ROUTES.auth.verifyOtp);
  };

  const aside = (
    <div className={styles.asideContent}>
      <div className={styles.asideTop}>
        <BrandLogo variant="ribbon" size="md" showTagline />
        <div className={styles.asideIllustrationWrap}>
          <Image
            src="/images/ishaara-login-illustration.png"
            alt="Campus sky and greenery illustration"
            width={1309}
            height={725}
            priority
            className={styles.asideIllustration}
          />
        </div>
      </div>

      <div className={styles.asideFooter}>
        <span className={styles.roleTag}>
          {activeRole === 'DRIVER_CONDUCTOR'
            ? 'Driver & Conductor Entry'
            : 'Student & Passenger Entry'}
        </span>
        <p className={styles.asideCopy}>
          Shared campus authentication with mobile OTP verification and role-aware
          onboarding.
        </p>
      </div>
    </div>
  );

  return (
    <AuthLayout
      header={{
        backHref: APP_ROUTES.home,
        backLabel: 'Welcome',
        rightSlot: (
          <span className={styles.headerBadge}>
            {activeRole === 'DRIVER_CONDUCTOR' ? 'Driver Flow' : 'Passenger Flow'}
          </span>
        ),
      }}
      aside={aside}
    >
      <div className={styles.content}>
        <div className={styles.mobileIllustration}>
          <Image
            src="/images/ishaara-login-illustration.png"
            alt="Campus sky and greenery illustration"
            width={1309}
            height={725}
            priority
            className={styles.mobileIllustrationImg}
          />
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.heading}>Welcome Back</h1>
          <p className={styles.subtitle}>Login to continue your campus commute</p>
        </div>

        <ErrorMessage message={formError} />

        {googleNotice ? (
          <div className={styles.mockNotice} role="status">
            <ShieldCheck size={17} className={styles.mockNoticeIcon} aria-hidden="true" />
            <span>{googleNotice}</span>
          </div>
        ) : null}

        {isBusy ? (
          <LoadingState
            compact
            label={
              submittingMode === 'google'
                ? 'Connecting mock Google session...'
                : 'Sending 6-digit verification code...'
            }
          />
        ) : null}

        <div className={styles.authActions}>
          <SecondaryButton
            fullWidth
            size="lg"
            disabled={isBusy}
            onClick={() => void handleGoogleContinue(false)}
            className={styles.providerButton}
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </SecondaryButton>

          {activeRole === 'PASSENGER' ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleGoogleContinue(true)}
              style={{
                border: 0,
                background: 'transparent',
                color: 'var(--color-brand-primary)',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'center',
                padding: '2px 0',
              }}
            >
              Demo: Sign in as Returning Student (Completed Profile) →
            </button>
          ) : null}

          <div className={styles.divider} role="separator" aria-label="or">
            <span className={styles.dividerLine} />
            <span className={styles.dividerText}>or</span>
            <span className={styles.dividerLine} />
          </div>

          {!showPhoneForm ? (
            <SecondaryButton
              fullWidth
              size="lg"
              disabled={isBusy}
              onClick={handlePhoneButtonClick}
              className={styles.providerButton}
            >
              <Phone size={18} aria-hidden="true" />
              <span>Continue with Phone</span>
            </SecondaryButton>
          ) : (
            <form onSubmit={handlePhoneSubmit} className={styles.phoneForm} noValidate>
              <FormField
                id="login-phone"
                label="Mobile Number"
                required
                error={phoneError ?? undefined}
                hint="Development mock adapter — no real SMS is dispatched."
              >
                <div className={styles.phoneInputGroup}>
                  <span className={styles.countryCode} aria-label="Country code +91">
                    +91
                  </span>
                  <input
                    id="login-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="Enter 10-digit mobile number"
                    value={phoneDigits}
                    disabled={isBusy}
                    aria-invalid={Boolean(phoneError)}
                    aria-describedby={phoneError ? 'login-phone-error' : undefined}
                    onChange={(e) => {
                      setPhoneDigits(normalizeIndianPhoneDigits(e.target.value));
                      if (phoneError) setPhoneError(null);
                    }}
                    className={styles.phoneInput}
                  />
                </div>
              </FormField>

              <PrimaryButton
                type="submit"
                variant="gradient"
                size="lg"
                fullWidth
                disabled={isBusy}
              >
                <span>Send Verification Code</span>
                <ArrowRight size={18} aria-hidden="true" />
              </PrimaryButton>
            </form>
          )}
        </div>

        <div className={styles.termsBlock}>
          <p className={styles.termsText}>
            By continuing, you agree to our{' '}
            <button
              type="button"
              className={styles.termsLink}
              onClick={() => setShowTerms((prev) => !prev)}
            >
              Terms &amp; Privacy Policy
            </button>
          </p>

          {showTerms ? (
            <div className={styles.termsPanel} role="region" aria-label="Terms and Privacy Policy summary">
              <p className={styles.termsPanelText}>
                ISHAARA uses your mobile number and profile role solely to verify campus
                commute access. In this frontend foundation phase, authentication runs
                against an explicit development mock adapter and stores temporary
                session state locally in your browser.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </AuthLayout>
  );
}

