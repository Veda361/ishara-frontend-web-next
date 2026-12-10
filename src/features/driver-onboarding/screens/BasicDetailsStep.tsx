'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  LocateFixed,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import { normalizeIndianPhoneDigits } from '@/features/auth/schemas/authSchemas';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingInput } from '@/features/driver-onboarding/components/OnboardingInput';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { COUNTRY_CODES } from '@/features/driver-onboarding/constants';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { validateBasicDetails } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import type { DriverBasicDetails } from '@/features/driver-onboarding/types';
import styles from './OnboardingSteps.module.css';

export function BasicDetailsStep() {
  const router = useRouter();
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveBasicDetails,
    editReturnToReview,
    goToStep,
  } = useDriverOnboarding();

  const [values, setValues] = useState<DriverBasicDetails>(data.basicDetails);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const handleUseCurrentLocation = () => {
    setLocationMessage(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationMessage(
        'Location services are unavailable in this browser. Please enter your address manually.',
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(4);
        const lng = position.coords.longitude.toFixed(4);
        setValues((prev) => ({
          ...prev,
          address: `Current Location (${lat}, ${lng})`,
          usedCurrentLocation: true,
        }));
        setFieldErrors((prev) => ({ ...prev, address: '' }));
        setLocationMessage(
          'Approximate coordinates captured. You can refine your city or locality manually.',
        );
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationMessage(
            'Location permission was denied. You can type your address manually above.',
          );
        } else {
          setLocationMessage(
            'Unable to fetch current location. Please enter your address manually.',
          );
        }
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateBasicDetails(values);
    if (!validation.success || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.formError ?? null);
      return;
    }

    setFieldErrors({});
    saveBasicDetails(validation.data);
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() =>
            editReturnToReview
              ? goToStep('REVIEW')
              : router.push(APP_ROUTES.driver.login)
          }
          backLabel={editReturnToReview ? 'Back to Review' : 'Back to Login'}
        />
      }
    >
      <form onSubmit={handleSubmit} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <h1 className={styles.heading}>Your Basic Details</h1>
            <p className={styles.subtitle}>
              Let&apos;s set up your driver profile. This helps us verify and
              assign you appropriately.
            </p>
          </div>

          <Image
            src="/images/driver/driver-steering-avatar.png"
            alt="Driver steering illustration"
            width={150}
            height={150}
            priority
            className={styles.heroIllustration}
          />
        </div>

        <ErrorMessage message={formError} />

        <div className={styles.fieldsColumn}>
          <OnboardingInput
            id="basic-full-name"
            label="Full Name"
            icon={User}
            error={fieldErrors.fullName}
          >
            <input
              id="basic-full-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={values.fullName}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, fullName: e.target.value }));
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                }
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <OnboardingInput
            id="basic-mobile"
            label="Mobile Number"
            icon={Phone}
            error={fieldErrors.mobileNumber}
          >
            <div className={styles.phoneRow}>
              <div className={styles.countryWrap}>
                <select
                  aria-label="Country code"
                  value={values.countryCode}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, countryCode: e.target.value }))
                  }
                  className={styles.countrySelect}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className={styles.chevronIcon} aria-hidden="true" />
              </div>
              <span className={styles.phoneDivider} aria-hidden="true" />
              <input
                id="basic-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={values.mobileNumber}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    mobileNumber: normalizeIndianPhoneDigits(e.target.value),
                  }));
                  if (fieldErrors.mobileNumber) {
                    setFieldErrors((prev) => ({ ...prev, mobileNumber: '' }));
                  }
                }}
                className={styles.rawInput}
              />
            </div>
          </OnboardingInput>

          <OnboardingInput
            id="basic-dob"
            label="Date of Birth"
            icon={Calendar}
            error={fieldErrors.dateOfBirth}
            hint="Drivers must be at least 18 years old."
          >
            <input
              id="basic-dob"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              value={values.dateOfBirth}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, dateOfBirth: e.target.value }));
                if (fieldErrors.dateOfBirth) {
                  setFieldErrors((prev) => ({ ...prev, dateOfBirth: '' }));
                }
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <div className={styles.addressGroup}>
            <OnboardingInput
              id="basic-address"
              label="Address"
              icon={MapPin}
              error={fieldErrors.address}
            >
              <input
                id="basic-address"
                type="text"
                autoComplete="street-address"
                placeholder="e.g. Jhansi, Uttar Pradesh"
                value={values.address}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    address: e.target.value,
                    usedCurrentLocation: false,
                  }));
                  if (fieldErrors.address) {
                    setFieldErrors((prev) => ({ ...prev, address: '' }));
                  }
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className={styles.locationBtn}
            >
              <LocateFixed size={17} aria-hidden="true" />
              <span>
                {locating ? 'Detecting location...' : 'Use current location'}
              </span>
            </button>

            {locationMessage ? (
              <p className={styles.locationNote} role="status">
                {locationMessage}
              </p>
            ) : null}
          </div>
        </div>

        <div className={styles.footerBar}>
          <PrimaryButton type="submit" variant="driver" size="lg" fullWidth>
            <span>{editReturnToReview ? 'Save & Return to Review' : 'Next'}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

