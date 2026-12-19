'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  IdCard,
  Phone,
  ShieldAlert,
  User,
} from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { ProfileFieldCard } from '@/components/auth/ProfileFieldCard';
import { RoleSelector } from '@/components/auth/RoleSelector';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { StepIndicator } from '@/components/ui/StepIndicator';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { validateProfileSetup } from '@/features/auth/schemas/authSchemas';
import { authService } from '@/features/auth/services/authService';
import { CAMPUS_OPTIONS } from '@/lib/constants';
import type { AccountRole } from '@/types/auth';
import styles from './SetupProfileView.module.css';

export function SetupProfileView() {
  const router = useRouter();
  const guard = useAuthGuard({ minStep: 'OTP_VERIFIED' });
  const {
    state,
    hydrated,
    sessionStatus,
    user,
    passengerProfile,
    driverProfile,
    setIntendedRole,
    saveCompletedProfile,
  } = useAuthSession();

  const existingDestination =
    hydrated && sessionStatus === 'authenticated'
      ? driverProfile || user?.globalRole === 'INDIVIDUAL_DRIVER'
        ? APP_ROUTES.driver.restoring
        : passengerProfile?.isProfileCompleted
          ? APP_ROUTES.passenger.dashboard
          : null
      : null;

  useEffect(() => {
    if (existingDestination) {
      router.replace(existingDestination);
    }
  }, [existingDestination, router]);

  const verifiedPhone =
    state.verifiedPhoneNumber ??
    state.otpChallenge?.phoneNumber ??
    '';

  const [fullName, setFullName] = useState(state.profile?.fullName ?? '');
  const [role, setRole] = useState<AccountRole>(
    state.profile?.role ?? state.intendedRole ?? 'DRIVER_CONDUCTOR',
  );
  const [campus, setCampus] = useState<string>(
    state.profile?.campus ?? CAMPUS_OPTIONS[0],
  );
  const [studentId, setStudentId] = useState(state.profile?.studentId ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    state.profile?.emergencyContactName ?? '',
  );
  const [emergencyContact, setEmergencyContact] = useState(
    state.profile?.emergencyContact ?? '',
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!guard.authorized || existingDestination) {
    if (existingDestination) {
      return (
        <AuthLayout maxWidth="compact">
          <LoadingState label="Restoring your existing ISHAARA profile..." />
        </AuthLayout>
      );
    }
    return <AuthRouteGate guard={guard} targetName="Profile Setup" />;
  }

  const handleRoleChange = (nextRole: AccountRole) => {
    setRole(nextRole);
    setIntendedRole(nextRole);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.studentId;
      delete next.campus;
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateProfileSetup({
      fullName,
      phoneNumber: verifiedPhone,
      role,
      campus,
      studentId,
      emergencyContactName,
      emergencyContact,
    });

    if (!validation.success || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.formError ?? null);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const res = await authService.submitProfileSetup(
      validation.data,
      passengerProfile?.preferences,
    );
    if (!res.ok || !res.data) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
        setFieldErrors(res.fieldErrors);
      }
      setFormError(res.error ?? 'Unable to save profile details.');
      setIsSubmitting(false);
      return;
    }

    saveCompletedProfile(res.data, {
      ...(res.data.user ? { user: res.data.user } : {}),
      ...(res.data.passengerProfile
        ? { passengerProfile: res.data.passengerProfile }
        : {}),
    });

    if (res.data.role === 'DRIVER_CONDUCTOR') {
      router.push(APP_ROUTES.driver.onboarding);
    } else {
      router.push(APP_ROUTES.passenger.dashboard);
    }
  };

  const aside = (
    <div className={styles.asideRoot}>
      <div className={styles.asideTop}>
        <StepIndicator currentStep={4} totalSteps={4} showProgressBar />

        <div className={styles.asideBadgeWrap}>
          <Image
            src="/images/ishaara-profile-badge.png"
            alt="ISHAARA ride profile card illustration"
            width={417}
            height={365}
            priority
            className={styles.asideBadgeImg}
          />
        </div>

        <div className={styles.asideText}>
          <h2 className={styles.asideHeading}>Role-Aware Onboarding</h2>
          <p className={styles.asideBody}>
            {role === 'DRIVER_CONDUCTOR'
              ? 'Selecting Driver / Conductor routes you directly into the Driver Onboarding entry without requiring student-only fields.'
              : 'Selecting Student / Passenger prepares your campus commute profile and route preferences.'}
          </p>
        </div>
      </div>

      <div className={styles.asideSummary}>
        <span className={styles.asideSummaryLabel}>Next Destination</span>
        <code className={styles.asideRoute}>
          {role === 'DRIVER_CONDUCTOR'
            ? APP_ROUTES.driver.onboarding
            : APP_ROUTES.passenger.dashboard}
        </code>
      </div>
    </div>
  );

  return (
    <AuthLayout
      header={{
        backHref: APP_ROUTES.auth.verifyOtp,
        backLabel: 'Back to OTP',
        rightSlot: <span className={styles.stepPill}>Step 4 of 4</span>,
      }}
      aside={aside}
    >
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.topRow}>
          <div className={styles.topCopy}>
            <StepIndicator
              currentStep={4}
              totalSteps={4}
              className={styles.mobileStep}
            />
            <h1 className={styles.heading}>Set up your profile</h1>
            <p className={styles.subtitle}>
              Help us personalize your ride experience
            </p>
          </div>

          <div className={styles.mobileBadge}>
            <Image
              src="/images/ishaara-profile-badge.png"
              alt="Profile card badge"
              width={96}
              height={84}
              priority
              className={styles.mobileBadgeImg}
            />
          </div>
        </div>

        <ErrorMessage message={formError} />

        <div className={styles.fields}>
          <ProfileFieldCard
            htmlFor="profile-full-name"
            label="Full Name"
            icon={User}
            error={fieldErrors.fullName}
          >
            <input
              id="profile-full-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.fullName)}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                }
              }}
              className={styles.textInput}
            />
          </ProfileFieldCard>

          <ProfileFieldCard
            htmlFor="profile-phone"
            label="Phone Number"
            icon={Phone}
            trailing={
              <span
                className={styles.verifiedBadge}
                title="Verified via OTP"
                aria-label="Verified phone number"
              >
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
            }
          >
            <input
              id="profile-phone"
              type="tel"
              readOnly
              value={verifiedPhone}
              className={styles.readOnlyInput}
            />
          </ProfileFieldCard>

          <RoleSelector
            value={role}
            onChange={handleRoleChange}
            disabled={isSubmitting}
          />

          <ProfileFieldCard
            htmlFor="profile-campus"
            label={
              role === 'DRIVER_CONDUCTOR'
                ? 'Primary Campus / Hub (Optional)'
                : 'College / Campus'
            }
            icon={Building2}
            error={fieldErrors.campus}
            trailing={<ChevronDown size={18} className={styles.chevron} aria-hidden="true" />}
          >
            <select
              id="profile-campus"
              value={campus}
              disabled={isSubmitting}
              onChange={(e) => {
                setCampus(e.target.value);
                if (fieldErrors.campus) {
                  setFieldErrors((prev) => ({ ...prev, campus: '' }));
                }
              }}
              className={styles.selectInput}
            >
              {role === 'DRIVER_CONDUCTOR' ? (
                <option value="">Assign later during driver onboarding</option>
              ) : null}
              {CAMPUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </ProfileFieldCard>

          {role === 'PASSENGER' ? (
            <ProfileFieldCard
              htmlFor="profile-student-id"
              label="Student ID (Optional)"
              icon={IdCard}
              error={fieldErrors.studentId}
            >
              <input
                id="profile-student-id"
                type="text"
                placeholder="e.g. SRGI2024"
                value={studentId}
                disabled={isSubmitting}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  if (fieldErrors.studentId) {
                    setFieldErrors((prev) => ({ ...prev, studentId: '' }));
                  }
                }}
                className={styles.textInput}
              />
            </ProfileFieldCard>
          ) : null}

          <ProfileFieldCard
            htmlFor="profile-emergency-name"
            label={
              role === 'PASSENGER'
                ? 'Emergency Contact Name *'
                : 'Emergency Contact Name (Optional)'
            }
            icon={User}
            error={fieldErrors.emergencyContactName}
          >
            <input
              id="profile-emergency-name"
              type="text"
              placeholder="e.g. Rajesh Sharma"
              value={emergencyContactName}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmergencyContactName(e.target.value);
                if (fieldErrors.emergencyContactName) {
                  setFieldErrors((prev) => ({ ...prev, emergencyContactName: '' }));
                }
              }}
              className={styles.textInput}
            />
          </ProfileFieldCard>

          <ProfileFieldCard
            htmlFor="profile-emergency"
            label={
              role === 'PASSENGER'
                ? 'Emergency Contact Number *'
                : 'Emergency Contact (Optional)'
            }
            icon={ShieldAlert}
            error={fieldErrors.emergencyContact}
          >
            <input
              id="profile-emergency"
              type="tel"
              inputMode="tel"
              placeholder="+91 91234 56789"
              value={emergencyContact}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmergencyContact(e.target.value);
                if (fieldErrors.emergencyContact) {
                  setFieldErrors((prev) => ({ ...prev, emergencyContact: '' }));
                }
              }}
              className={styles.textInput}
            />
          </ProfileFieldCard>
        </div>

        {isSubmitting ? (
          <LoadingState compact label="Saving your profile..." />
        ) : null}

        <div className={styles.submitWrap}>
          <PrimaryButton
            type="submit"
            variant="gradient"
            size="lg"
            fullWidth
            disabled={isSubmitting}
          >
            <span>
              {role === 'DRIVER_CONDUCTOR'
                ? 'Continue to Driver Onboarding'
                : 'Continue'}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </AuthLayout>
  );
}

