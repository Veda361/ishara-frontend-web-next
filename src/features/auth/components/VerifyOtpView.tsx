'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { OtpInput } from '@/components/auth/OtpInput';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  normalizeIndianPhoneDigits,
  validateOtpCode,
} from '@/features/auth/schemas/authSchemas';
import { authService } from '@/features/auth/services/authService';
import { OTP_LENGTH, OTP_RESEND_SECONDS } from '@/lib/constants';
import styles from './VerifyOtpView.module.css';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function VerifyOtpView() {
  const router = useRouter();
  const guard = useAuthGuard({ minStep: 'OTP_PENDING' });
  const { state, markOtpVerified, updateOtpChallenge } = useAuthSession();

  const [otpValue, setOtpValue] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(OTP_RESEND_SECONDS);

  useEffect(() => {
    if (!state.otpChallenge) return;

    const updateRemaining = () => {
      const remaining = Math.ceil(
        (state.otpChallenge!.resendAvailableAt - Date.now()) / 1000,
      );
      setSecondsLeft(Math.max(0, remaining));
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [state.otpChallenge]);

  if (!guard.authorized || !state.otpChallenge) {
    return <AuthRouteGate guard={guard} targetName="OTP Verification" />;
  }

  const challenge = state.otpChallenge;

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const validation = validateOtpCode(otpValue);
    if (!validation.success || !validation.data) {
      setErrorMessage(validation.fieldErrors.otp ?? 'Enter the 6-digit code.');
      return;
    }

    setIsVerifying(true);
    const res = await authService.verifyOtpCode(
      challenge.challengeId,
      validation.data.code,
    );

    if (!res.ok || !res.data) {
      setErrorMessage(res.error ?? 'OTP verification failed. Please try again.');
      setIsVerifying(false);
      return;
    }

    markOtpVerified(res.data.verifiedPhoneNumber, res.data.serverSession);
    if (res.data.serverSession) {
      if (state.postOtpRoute) {
        router.push(state.postOtpRoute);
        return;
      }
      if (res.data.serverSession.role === 'DRIVER_CONDUCTOR') {
        router.push(APP_ROUTES.driver.restoring);
        return;
      }
      if (res.data.serverSession.profileComplete) {
        router.push(APP_ROUTES.passenger.dashboard);
        return;
      }
      router.push(APP_ROUTES.passenger.setupProfile);
      return;
    }
    if (state.postOtpRoute) {
      router.push(state.postOtpRoute);
      return;
    }
    router.push(APP_ROUTES.auth.setupProfile);
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending || isVerifying) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsResending(true);

    const digits = normalizeIndianPhoneDigits(challenge.phoneNumber);
    const res = await authService.resendPhoneOtp(challenge.challengeId, digits);
    if (!res.ok || !res.data) {
      setErrorMessage(res.error ?? 'Unable to resend verification code.');
      setIsResending(false);
      return;
    }

    updateOtpChallenge(res.data);
    setOtpValue('');
    setStatusMessage('A new 6-digit verification code has been requested.');
    setIsResending(false);
  };

  const isBusy = isVerifying || isResending;

  return (
    <AuthLayout
      maxWidth="compact"
      header={{
        backHref: APP_ROUTES.auth.login,
        backLabel: 'Change Number',
      }}
    >
      <form onSubmit={handleVerify} className={styles.form} noValidate>
        <div className={styles.badgeWrap}>
          <Image
            src="/images/ishaara-otp-badge.png"
            alt="ISHAARA phone verification icon"
            width={92}
            height={92}
            priority
            className={styles.badgeImg}
          />
        </div>

        <div className={styles.headerBlock}>
          <h1 id="otp-heading" className={styles.heading}>
            Verify your number
          </h1>
          <p className={styles.subtitle}>We&apos;ve sent a 6-digit code to</p>
          <p className={styles.phoneDisplay}>{challenge.maskedPhoneNumber}</p>
        </div>

        <OtpInput
          value={otpValue}
          onChange={(next) => {
            setOtpValue(next);
            if (errorMessage) setErrorMessage(null);
          }}
          length={OTP_LENGTH}
          disabled={isBusy}
          hasError={Boolean(errorMessage)}
          ariaLabelledBy="otp-heading"
        />

        <div className={styles.resendRow}>
          {secondsLeft > 0 ? (
            <p className={styles.countdownText}>
              Resend code in{' '}
              <span className={styles.countdownDigits}>
                {formatCountdown(secondsLeft)}
              </span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isBusy}
              className={styles.resendButton}
            >
              {isResending ? 'Sending new code...' : 'Resend code'}
            </button>
          )}
        </div>

        <ErrorMessage message={errorMessage} />

        {statusMessage ? (
          <p className={styles.statusNote} role="status">
            {statusMessage}
          </p>
        ) : null}

        {isVerifying ? (
          <LoadingState compact label="Verifying your 6-digit code..." />
        ) : null}

        <div className={styles.submitWrap}>
          <PrimaryButton
            type="submit"
            variant="gradient"
            size="lg"
            fullWidth
            disabled={isBusy || otpValue.length < OTP_LENGTH}
          >
            {isVerifying ? 'Verifying...' : 'Verify'}
          </PrimaryButton>
        </div>

        <p className={styles.mockHint}>
          Enter the 6-digit verification code dispatched for your session.
        </p>
      </form>
    </AuthLayout>
  );
}

