'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  IdCard,
  Mail,
  Phone,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useAnimationController } from '@/components/animations/AnimationProvider';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { StepIndicator } from '@/components/ui/StepIndicator';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  normalizeIndianPhoneDigits,
  validateProfileSetup,
} from '@/features/auth/schemas/authSchemas';
import { authService } from '@/features/auth/services/authService';
import { CAMPUS_OPTIONS } from '@/lib/constants';
import commonStyles from '../components/PassengerCommon.module.css';
import styles from './StudentProfileSetupScreen.module.css';

export function StudentProfileSetupScreen() {
  const router = useRouter();
  const { showToast } = useAnimationController();
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'PASSENGER',
  });
  const {
    state,
    hydrated,
    sessionStatus,
    user,
    passengerProfile,
    refreshServerSession,
    saveCompletedProfile,
  } = useAuthSession();

  const shouldRedirectToDashboard = Boolean(
    hydrated &&
      sessionStatus === 'authenticated' &&
      passengerProfile?.isProfileCompleted &&
      user?.name &&
      !/^User \d{4}$/.test(user.name.trim()),
  );

  useEffect(() => {
    if (shouldRedirectToDashboard) {
      router.replace(APP_ROUTES.passenger.dashboard);
    }
  }, [router, shouldRedirectToDashboard]);

  const initialPhoneDigits = normalizeIndianPhoneDigits(
    user?.phoneNumber ??
      state.profile?.phoneNumber ??
      state.verifiedPhoneNumber ??
      '',
  );

  const [fullName, setFullName] = useState(
    user?.name && !/^User \d{4}$/.test(user.name.trim())
      ? user.name
      : (state.profile?.fullName ?? state.googleName ?? ''),
  );
  const [phoneDigits, setPhoneDigits] = useState(initialPhoneDigits);
  const [phoneVerified, setPhoneVerified] = useState(
    Boolean(
      user?.phoneNumberVerified ||
        state.verifiedPhoneNumber ||
        state.profile?.phoneVerified,
    ),
  );
  const [otpPanelOpen, setOtpPanelOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  const serverCampus =
    typeof passengerProfile?.preferences?.campus === 'string'
      ? passengerProfile.preferences.campus
      : undefined;
  const serverStudentId =
    typeof passengerProfile?.preferences?.studentId === 'string'
      ? passengerProfile.preferences.studentId
      : undefined;

  const [campus, setCampus] = useState(
    serverCampus ?? state.profile?.campus ?? CAMPUS_OPTIONS[0],
  );
  const [campusSearchOpen, setCampusSearchOpen] = useState(false);
  const [campusSearchText, setCampusSearchText] = useState('');

  const [studentId, setStudentId] = useState(
    serverStudentId ?? state.profile?.studentId ?? '',
  );
  const [emergencyContactName, setEmergencyContactName] = useState(
    passengerProfile?.emergencyContactName ??
      state.profile?.emergencyContactName ??
      '',
  );
  const [emergencyContact, setEmergencyContact] = useState(
    passengerProfile?.emergencyContactPhone
      ? normalizeIndianPhoneDigits(passengerProfile.emergencyContactPhone)
      : (state.profile?.emergencyContact ?? ''),
  );

  const hydratedServerValuesRef = useRef(false);
  useEffect(() => {
    if (hydratedServerValuesRef.current || !user) return;
    hydratedServerValuesRef.current = true;
    if (!fullName && user.name && !/^User \d{4}$/.test(user.name.trim())) {
      setFullName(user.name);
    }
    if (!phoneDigits && user.phoneNumber) {
      setPhoneDigits(normalizeIndianPhoneDigits(user.phoneNumber));
    }
    if (user.phoneNumberVerified) {
      setPhoneVerified(true);
    }
    if (serverCampus) setCampus(serverCampus);
    if (!studentId && serverStudentId) setStudentId(serverStudentId);
    if (!emergencyContactName && passengerProfile?.emergencyContactName) {
      setEmergencyContactName(passengerProfile.emergencyContactName);
    }
    if (!emergencyContact && passengerProfile?.emergencyContactPhone) {
      setEmergencyContact(
        normalizeIndianPhoneDigits(passengerProfile.emergencyContactPhone),
      );
    }
  }, [
    emergencyContact,
    emergencyContactName,
    fullName,
    passengerProfile,
    phoneDigits,
    serverCampus,
    serverStudentId,
    studentId,
    user,
  ]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!guard.authorized || shouldRedirectToDashboard) {
    if (shouldRedirectToDashboard) {
      return (
        <AuthLayout maxWidth="compact">
          <LoadingState label="Profile already completed. Opening Passenger Dashboard..." />
        </AuthLayout>
      );
    }
    return (
      <AuthRouteGate
        guard={guard}
        targetName="Complete Your Student Profile"
      />
    );
  }

  const googleEmail =
    state.profile?.email ?? state.googleEmail ?? state.authEmail;

  const filteredCampuses = CAMPUS_OPTIONS.filter((c) =>
    c.toLowerCase().includes(campusSearchText.trim().toLowerCase()),
  );

  const handleStartInlineOtp = async () => {
    setOtpMessage(null);
    const res = await authService.requestPhoneOtp(phoneDigits);
    if (!res.ok || !res.data) {
      setOtpMessage(res.error ?? 'Enter a valid 10-digit mobile number.');
      return;
    }
    setOtpChallengeId(res.data.challengeId);
    setOtpPanelOpen(true);
    setOtpMessage(
      `Verification code sent to ${res.data.maskedPhoneNumber}.`,
    );
  };

  const handleVerifyInlineOtp = async () => {
    if (!otpChallengeId) return;
    setOtpBusy(true);
    setOtpMessage(null);
    const res = await authService.verifyOtpCode(otpChallengeId, otpCode);
    setOtpBusy(false);

    if (!res.ok || !res.data) {
      setOtpMessage(res.error ?? 'Invalid code. Try again.');
      return;
    }

    setPhoneVerified(true);
    setOtpPanelOpen(false);
    setOtpCode('');
    setOtpMessage('Phone number verified.');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    // Role is fixed to PASSENGER automatically by authentication flow (never ask user to pick a role)
    const validation = validateProfileSetup({
      fullName,
      email: googleEmail,
      phoneNumber: phoneDigits,
      phoneVerified,
      role: 'PASSENGER',
      campus,
      studentId,
      emergencyContactName,
      emergencyContact,
    });

    if (!validation.success || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setFormError(
        validation.formError ??
          'Please correct the highlighted fields before continuing.',
      );
      return;
    }

    if (submitting) return;
    setFieldErrors({});
    setSubmitting(true);

    const res = await authService.submitProfileSetup(
      validation.data,
      passengerProfile?.preferences,
    );
    if (!res.ok || !res.data) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
        setFieldErrors(res.fieldErrors);
      }
      setFormError(
        res.error ?? 'Could not save your student profile. Please try again.',
      );
      setSubmitting(false);
      return;
    }

    if (res.data.passengerProfile && !res.data.passengerProfile.isProfileCompleted) {
      setFormError(
        'Emergency contact name and phone number are required to complete your passenger profile.',
      );
      setSubmitting(false);
      return;
    }

    saveCompletedProfile(res.data, {
      ...(res.data.user ? { user: res.data.user } : {}),
      ...(res.data.passengerProfile
        ? { passengerProfile: res.data.passengerProfile }
        : {}),
    });
    void refreshServerSession();
    showToast({
      tone: 'success',
      title: 'Profile Updated',
      message: `Saved commute profile for ${res.data.fullName} (${res.data.campus}).`,
    });
    router.push(APP_ROUTES.passenger.dashboard);
  };

  const aside = (
    <div className={styles.asideRoot}>
      <div className={styles.asideTop}>
        <StepIndicator currentStep={4} totalSteps={4} showProgressBar />

        <div className={styles.badgeWrap}>
          <Image
            src="/images/ishaara-profile-badge.png"
            alt="Student ride profile card illustration"
            width={240}
            height={210}
            priority
            style={{ width: '100%', maxWidth: '220px', height: 'auto' }}
          />
        </div>

        <div>
          <h2 className={styles.asideTitle}>Campus Commute Ready</h2>
          <p className={styles.asideBody}>
            Your Student / Passenger profile has been automatically initialized
            from sign-in. Complete your campus details below to unlock shuttle
            search, instant booking, and digital passes.
          </p>
        </div>
      </div>

      {googleEmail ? (
        <div className={styles.emailPill}>
          <Mail size={15} aria-hidden="true" />
          <span>Signed in as {googleEmail}</span>
        </div>
      ) : null}
    </div>
  );

  return (
    <AuthLayout
      header={{
        backHref: `${APP_ROUTES.auth.login}?role=PASSENGER`,
        backLabel: 'Back',
        rightSlot: (
          <span
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: '#eef0ff',
              color: '#3025d9',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            Student Onboarding
          </span>
        ),
      }}
      aside={aside}
    >
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.headerRow}>
          <div>
            <p className={styles.stepEyebrow}>STEP 4 OF 4</p>
            <h1 className={styles.heading}>Set up your profile</h1>
            <p className={styles.subtitle}>
              Help us personalize your ride experience
            </p>
          </div>
          <Image
            src="/images/ishaara-profile-badge.png"
            alt=""
            width={68}
            height={60}
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          />
        </div>

        <ErrorMessage message={formError} />

        {otpMessage ? (
          <div className={commonStyles.feedbackBannerInfo} role="status">
            {otpMessage}
          </div>
        ) : null}

        <div className={styles.fieldList}>
          {/* 1. Full Name */}
          <div>
            <div
              className={`${styles.fieldCard} ${fieldErrors.fullName ? styles.fieldCardError : ''}`}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <User size={18} />
              </span>
              <div className={styles.fieldBody}>
                <label htmlFor="student-full-name" className={styles.fieldLabel}>
                  Full Name *
                </label>
                <input
                  id="student-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((p) => {
                        const next = { ...p };
                        delete next.fullName;
                        return next;
                      });
                    }
                  }}
                  placeholder="Aarav Sharma"
                  className={styles.input}
                  required
                />
              </div>
            </div>
            {fieldErrors.fullName ? (
              <p className={styles.fieldErrorText}>{fieldErrors.fullName}</p>
            ) : null}
          </div>

          {/* 2. Verified Google Email (when available) */}
          {googleEmail ? (
            <div className={styles.fieldCard}>
              <span className={styles.fieldIcon} aria-hidden="true">
                <Mail size={18} />
              </span>
              <div className={styles.fieldBody}>
                <span className={styles.fieldLabel}>Email Address (Google)</span>
                <p
                  style={{
                    margin: '2px 0 0',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: '#11152f',
                  }}
                >
                  {googleEmail}
                </p>
              </div>
              <CheckCircle2
                size={20}
                color="#16a765"
                aria-label="Verified email"
              />
            </div>
          ) : null}

          {/* 3. Phone Number with +91 & optional inline OTP verify */}
          <div>
            <div
              className={`${styles.fieldCard} ${fieldErrors.phoneNumber ? styles.fieldCardError : ''}`}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <Phone size={18} />
              </span>
              <div className={styles.fieldBody}>
                <label htmlFor="student-phone" className={styles.fieldLabel}>
                  Phone Number *
                </label>
                <div className={styles.phoneInputRow}>
                  <span className={styles.prefix}>+91</span>
                  <input
                    id="student-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phoneDigits}
                    onChange={(e) => {
                      const next = normalizeIndianPhoneDigits(e.target.value);
                      setPhoneDigits(next);
                      setPhoneVerified(false);
                    }}
                    placeholder="98765 43210"
                    className={styles.input}
                    required
                  />
                </div>
              </div>
              {phoneVerified ? (
                <CheckCircle2
                  size={20}
                  color="#16a765"
                  aria-label="Phone verified"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartInlineOtp()}
                  className={styles.verifyMiniBtn}
                >
                  Verify OTP
                </button>
              )}
            </div>
            {fieldErrors.phoneNumber ? (
              <p className={styles.fieldErrorText}>{fieldErrors.phoneNumber}</p>
            ) : null}

            {otpPanelOpen ? (
              <div className={styles.campusPickerPanel}>
                <label
                  htmlFor="inline-student-otp"
                  style={{ fontSize: '0.78rem', fontWeight: 700, color: '#343a59' }}
                >
                  Enter 6-digit OTP code
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="inline-student-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="123456"
                    style={{
                      flex: 1,
                      height: '40px',
                      padding: '0 12px',
                      borderRadius: '10px',
                      border: '1px solid #d5d9f2',
                      fontWeight: 700,
                    }}
                  />
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={() => void handleVerifyInlineOtp()}
                    style={{
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: 0,
                      backgroundColor: '#4035f5',
                      color: '#ffffff',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {otpBusy ? 'Checking...' : 'Confirm'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* 4. Searchable College / Campus Selector */}
          <div>
            <button
              type="button"
              onClick={() => setCampusSearchOpen((prev) => !prev)}
              aria-expanded={campusSearchOpen}
              className={`${styles.fieldCard} ${fieldErrors.campus ? styles.fieldCardError : ''}`}
              style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <Building2 size={18} />
              </span>
              <span className={styles.fieldBody}>
                <span className={styles.fieldLabel}>College / Campus *</span>
                <span
                  style={{
                    display: 'block',
                    marginTop: '2px',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: '#11152f',
                  }}
                >
                  {campus}
                </span>
              </span>
              <ChevronDown size={18} color="#777b9b" aria-hidden="true" />
            </button>

            {campusSearchOpen ? (
              <div
                className={styles.campusPickerPanel}
                role="region"
                aria-label="Search college or campus"
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '10px',
                    backgroundColor: '#f7f8ff',
                    border: '1px solid #e2e5f3',
                  }}
                >
                  <Search size={15} color="#777b9b" aria-hidden="true" />
                  <input
                    type="text"
                    value={campusSearchText}
                    onChange={(e) => setCampusSearchText(e.target.value)}
                    placeholder="Search college or campus..."
                    aria-label="Filter campuses"
                    style={{
                      border: 0,
                      background: 'transparent',
                      width: '100%',
                      fontSize: '0.875rem',
                      outline: 'none',
                    }}
                  />
                </div>
                {filteredCampuses.length === 0 ? (
                  <p style={{ margin: '4px 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                    No matching campus found in supported list.
                  </p>
                ) : (
                  filteredCampuses.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setCampus(option);
                        setCampusSearchOpen(false);
                      }}
                      className={`${styles.campusOption} ${campus === option ? styles.campusOptionSelected : ''}`}
                    >
                      <span>{option}</span>
                      {campus === option ? (
                        <CheckCircle2 size={16} aria-hidden="true" />
                      ) : null}
                    </button>
                  ))
                )}
              </div>
            ) : null}
            {fieldErrors.campus ? (
              <p className={styles.fieldErrorText}>{fieldErrors.campus}</p>
            ) : null}
          </div>

          {/* 5. Student ID (Optional) */}
          <div>
            <div
              className={`${styles.fieldCard} ${fieldErrors.studentId ? styles.fieldCardError : ''}`}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <IdCard size={18} />
              </span>
              <div className={styles.fieldBody}>
                <label htmlFor="student-id-input" className={styles.fieldLabel}>
                  Student ID (Optional)
                </label>
                <input
                  id="student-id-input"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. SRGI2024"
                  className={styles.input}
                />
              </div>
            </div>
            {fieldErrors.studentId ? (
              <p className={styles.fieldErrorText}>{fieldErrors.studentId}</p>
            ) : null}
          </div>

          {/* 6. Emergency Contact Name & Phone */}
          <div>
            <div
              className={`${styles.fieldCard} ${fieldErrors.emergencyContactName ? styles.fieldCardError : ''}`}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <ShieldAlert size={18} />
              </span>
              <div className={styles.fieldBody}>
                <label
                  htmlFor="student-emergency-name"
                  className={styles.fieldLabel}
                >
                  Emergency Contact Name *
                </label>
                <input
                  id="student-emergency-name"
                  type="text"
                  value={emergencyContactName}
                  onChange={(e) => {
                    setEmergencyContactName(e.target.value);
                    if (fieldErrors.emergencyContactName) {
                      setFieldErrors((p) => {
                        const next = { ...p };
                        delete next.emergencyContactName;
                        return next;
                      });
                    }
                  }}
                  placeholder="e.g. Rajesh Sharma"
                  className={styles.input}
                  required
                />
              </div>
            </div>
            {fieldErrors.emergencyContactName ? (
              <p className={styles.fieldErrorText}>
                {fieldErrors.emergencyContactName}
              </p>
            ) : null}
          </div>

          <div>
            <div
              className={`${styles.fieldCard} ${fieldErrors.emergencyContact ? styles.fieldCardError : ''}`}
            >
              <span className={styles.fieldIcon} aria-hidden="true">
                <Phone size={18} />
              </span>
              <div className={styles.fieldBody}>
                <label
                  htmlFor="student-emergency-phone"
                  className={styles.fieldLabel}
                >
                  Emergency Contact Number *
                </label>
                <input
                  id="student-emergency-phone"
                  type="tel"
                  value={emergencyContact}
                  onChange={(e) => {
                    setEmergencyContact(e.target.value);
                    if (fieldErrors.emergencyContact) {
                      setFieldErrors((p) => {
                        const next = { ...p };
                        delete next.emergencyContact;
                        return next;
                      });
                    }
                  }}
                  placeholder="+91 91234 56789"
                  className={styles.input}
                  required
                />
              </div>
            </div>
            {fieldErrors.emergencyContact ? (
              <p className={styles.fieldErrorText}>
                {fieldErrors.emergencyContact}
              </p>
            ) : null}
          </div>
        </div>

        {submitting ? (
          <LoadingState compact label="Saving your student profile..." />
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className={commonStyles.primaryCta}
        >
          <span>{submitting ? 'Completing Profile...' : 'Complete Profile'}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </AuthLayout>
  );
}

