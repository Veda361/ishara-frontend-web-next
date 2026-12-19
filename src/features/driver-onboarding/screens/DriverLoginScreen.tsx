'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, Mail, Phone, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { sanitizeInternalNextPath } from '@/features/auth/utils/routeDecision';
import {
  normalizeIndianPhoneDigits,
  validateEmailInput,
  validatePhoneInput,
} from '@/features/auth/schemas/authSchemas';
import { authService } from '@/features/auth/services/authService';
import { COUNTRY_CODES } from '@/features/driver-onboarding/constants';
import { cn } from '@/lib/utils';
import styles from './DriverLoginScreen.module.css';

type LoginTab = 'mobile' | 'email';

function GoogleGlyph() {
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

export interface DriverLoginScreenProps {
  nextPath?: string;
}

export function DriverLoginScreen({ nextPath }: DriverLoginScreenProps = {}) {
  const router = useRouter();
  const safeNext = sanitizeInternalNextPath(nextPath);
  const {
    hydrated,
    sessionStatus,
    user,
    driverProfile,
    setIntendedRole,
    beginOtpChallenge,
    completeDirectDriverAuth,
    resetSession,
  } = useAuthSession();

  const [activeTab, setActiveTab] = useState<LoginTab>('mobile');
  const [countryCode, setCountryCode] = useState<string>(COUNTRY_CODES[0].code);
  const [mobileDigits, setMobileDigits] = useState('');
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<'google' | 'mobile' | 'email' | null>(
    null,
  );

  // Restore already-authenticated driver sessions cleanly instead of showing login again.
  useEffect(() => {
    if (!hydrated || sessionStatus !== 'authenticated' || !user) return;
    if (user.globalRole === 'INDIVIDUAL_DRIVER' || Boolean(driverProfile)) {
      router.replace(safeNext ?? APP_ROUTES.driver.restoring);
    }
  }, [driverProfile, hydrated, router, safeNext, sessionStatus, user]);

  const isBusy = submitting !== null;

  const handleGoogleSignIn = async () => {
    if (isBusy) return;
    setFormError(null);
    setFieldError(null);
    setInfoNotice(null);
    setSubmitting('google');
    setIntendedRole('DRIVER_CONDUCTOR');

    const res = await authService.startGoogleSignIn('DRIVER_CONDUCTOR', safeNext);
    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Google authentication failed. Please try again.');
      setSubmitting(null);
      return;
    }

    if (res.data.redirectUrl && typeof window !== 'undefined') {
      window.location.assign(res.data.redirectUrl);
      return;
    }

    if (res.data.requiresPhoneVerification) {
      setInfoNotice(
        `Google identity (${res.data.email}) ready. Confirm or enter your mobile number below to verify via OTP.`,
      );
      setActiveTab('mobile');
      setMobileDigits(res.data.suggestedPhoneDigits);
      setSubmitting(null);
      return;
    }

    completeDirectDriverAuth({
      authMethod: 'GOOGLE',
      email: res.data.email,
    });
    router.push(safeNext ?? APP_ROUTES.driver.restoring);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setFormError(null);
    setFieldError(null);
    setInfoNotice(null);
    setIntendedRole('DRIVER_CONDUCTOR');

    if (activeTab === 'mobile') {
      const check = validatePhoneInput(mobileDigits);
      if (!check.success || !check.data) {
        setFieldError(check.fieldErrors.phoneNumber ?? 'Enter a valid mobile number.');
        return;
      }

      setSubmitting('mobile');
      const res = await authService.requestPhoneOtp(check.data.phoneDigits);
      if (!res.ok || !res.data) {
        setFormError(res.error ?? 'Unable to send OTP verification code.');
        setSubmitting(null);
        return;
      }

      beginOtpChallenge({
        challenge: res.data,
        authMethod: 'PHONE_OTP',
        intendedRole: 'DRIVER_CONDUCTOR',
        postOtpRoute: safeNext ?? APP_ROUTES.driver.restoring,
      });

      router.push(APP_ROUTES.auth.verifyOtp);
      return;
    }

    // Email-registered driver accounts authenticate via Google OAuth account chooser.
    const emailCheck = validateEmailInput(email);
    if (!emailCheck.success || !emailCheck.data) {
      setFieldError(emailCheck.fieldErrors.email ?? 'Enter a valid email address.');
      return;
    }

    setInfoNotice(
      `Select "${emailCheck.data.email}" in the Google account picker to restore your Driver account.`,
    );
    await handleGoogleSignIn();
    return;
  };

  return (
    <div className={styles.page}>
      <div className={styles.topNav}>
        <Link href={APP_ROUTES.home} className={styles.navBackLink}>
          Back to Welcome
        </Link>
        <Link href={APP_ROUTES.auth.selectAccount} className={styles.navSwitchLink}>
          Switch Account
        </Link>
      </div>

      <main className={styles.main}>
        <div className={styles.card}>
          <section className={styles.heroPanel}>
            <div className={styles.heroBrand}>
              <BrandLogo variant="pin" size="md" showTagline />
            </div>

            <div className={styles.heroBody}>
              <div className={styles.heroCopy}>
                <h1 className={styles.heading}>Driver &amp; Conductor Login</h1>
                <p className={styles.subtitle}>
                  Access your trips, manage rides and keep the campus moving.
                </p>
              </div>

              <div className={styles.heroImageWrap}>
                <Image
                  src="/images/driver/driver-login-hero.png"
                  alt="ISHAARA driver standing beside an SRGI campus shuttle bus"
                  width={593}
                  height={677}
                  priority
                  className={styles.heroImage}
                />
              </div>
            </div>
          </section>

          <section className={styles.formPanel} aria-label="Driver sign-in options">
            <ErrorMessage message={formError} />

            {hydrated && sessionStatus === 'authenticated' && user && !driverProfile ? (
              <div className={styles.infoBanner} role="status">
                <span>
                  Currently signed in as Student/Passenger (<strong>{user.email}</strong>).{' '}
                  Sign out before signing in with your separate Driver Google email so accounts stay separate.{' '}
                </span>
                <button
                  type="button"
                  onClick={resetSession}
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: 0,
                    color: '#0b46f6',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Sign Out
                </button>
              </div>
            ) : null}

            {infoNotice ? (
              <div className={styles.infoBanner} role="status">
                {infoNotice}
              </div>
            ) : null}

            {isBusy ? (
              <LoadingState
                compact
                label={
                  submitting === 'google'
                    ? 'Connecting Google sign-in...'
                    : submitting === 'mobile'
                      ? 'Sending 6-digit OTP...'
                      : 'Verifying email sign-in...'
                }
              />
            ) : null}

            <SecondaryButton
              fullWidth
              size="lg"
              disabled={isBusy}
              onClick={handleGoogleSignIn}
              className={styles.googleBtn}
            >
              <GoogleGlyph />
              <span>Continue with Google</span>
            </SecondaryButton>

            <div className={styles.orRow} role="separator" aria-label="OR">
              <span className={styles.orLine} />
              <span className={styles.orText}>OR</span>
              <span className={styles.orLine} />
            </div>

            <div
              className={styles.tabs}
              role="tablist"
              aria-label="Choose sign-in method"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'mobile'}
                onClick={() => {
                  setActiveTab('mobile');
                  setFieldError(null);
                  setFormError(null);
                }}
                className={cn(
                  styles.tabBtn,
                  activeTab === 'mobile' && styles.tabBtnActive,
                )}
              >
                Mobile Number
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'email'}
                onClick={() => {
                  setActiveTab('email');
                  setFieldError(null);
                  setFormError(null);
                }}
                className={cn(
                  styles.tabBtn,
                  activeTab === 'email' && styles.tabBtnActive,
                )}
              >
                Email
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              {activeTab === 'mobile' ? (
                <div className={styles.fieldGroup}>
                  <label htmlFor="driver-mobile" className="sr-only">
                    Mobile Number
                  </label>
                  <div className={cn(styles.inputShell, fieldError && styles.inputError)}>
                    <div className={styles.countrySelectWrap}>
                      <select
                        aria-label="Country code"
                        value={countryCode}
                        disabled={isBusy}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className={styles.countrySelect}
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={15} className={styles.countryChevron} aria-hidden="true" />
                    </div>

                    <span className={styles.inputDivider} aria-hidden="true" />

                    <Phone size={17} className={styles.fieldIcon} aria-hidden="true" />

                    <input
                      id="driver-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="Enter your mobile number"
                      value={mobileDigits}
                      disabled={isBusy}
                      aria-invalid={Boolean(fieldError)}
                      onChange={(e) => {
                        setMobileDigits(normalizeIndianPhoneDigits(e.target.value));
                        if (fieldError) setFieldError(null);
                      }}
                      className={styles.textInput}
                    />
                  </div>
                  {fieldError ? (
                    <p className={styles.fieldError} role="alert">
                      {fieldError}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className={styles.fieldGroup}>
                  <label htmlFor="driver-email" className="sr-only">
                    Email address
                  </label>
                  <div className={cn(styles.inputShell, fieldError && styles.inputError)}>
                    <Mail size={17} className={styles.fieldIcon} aria-hidden="true" />
                    <input
                      id="driver-email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      value={email}
                      disabled={isBusy}
                      aria-invalid={Boolean(fieldError)}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      className={styles.textInput}
                    />
                  </div>
                  {fieldError ? (
                    <p className={styles.fieldError} role="alert">
                      {fieldError}
                    </p>
                  ) : null}
                </div>
              )}

              <PrimaryButton
                type="submit"
                variant="driver"
                size="lg"
                fullWidth
                disabled={isBusy}
              >
                <span>{isBusy ? 'Please wait...' : 'Continue'}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </PrimaryButton>
            </form>

            <div className={styles.secureCard}>
              <span className={styles.secureIcon} aria-hidden="true">
                <ShieldCheck size={19} />
              </span>
              <div>
                <p className={styles.secureTitle}>Secure Login</p>
                <p className={styles.secureText}>
                  Your information is safe and protected with us.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

